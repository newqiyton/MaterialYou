/*
 * Vencord userplugin: Material You
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import "./styles.css";

import { ChatBarButton, ChatBarButtonFactory } from "@api/ChatButtons";
import * as DataStore from "@api/DataStore";
import { definePluginSettings } from "@api/Settings";
import definePlugin, { IconComponent, OptionType, SettingsDefinition } from "@utils/types";
import { showToast, useState } from "@webpack/common";
import type { ReactNode } from "react";

import { DEFAULT_CONFIG, extractWallpaperSeeds, SEED_COLORS, ThemeConfig } from "./palettes";
import { SettingsUI } from "./SettingsUI";
import { buildCss } from "./theme";

const FONT_KEY = "MaterialYou_font";
const WALLPAPER_KEY = "MaterialYou_wallpaper";
const FONT_FAMILY = "MaterialYouImported";

interface StoredFont { fileName: string; data: ArrayBuffer; }
interface StoredWallpaper { dataUrl: string; extractedSeeds: string[]; }

let styleEl: HTMLStyleElement | null = null;
let fontFace: FontFace | null = null;
let loadedFontName: string | null = null;
let loadedWallpaper: StoredWallpaper | null = null;
let running = false;

const CONFIG_KEYS = Object.keys(DEFAULT_CONFIG) as (keyof ThemeConfig)[];

function buildSettingsDef() {
    const def: Record<string, any> = {};
    for (const key of CONFIG_KEYS) {
        def[key] = {
            type: OptionType.CUSTOM,
            default: DEFAULT_CONFIG[key],
            onChange: () => apply()
        };
    }
    def.studio = {
        type: OptionType.COMPONENT,
        component: () => <MaterialYouStudio />
    };
    return def as {
        [K in keyof ThemeConfig]: { type: OptionType.CUSTOM; default: ThemeConfig[K]; onChange: () => void; };
    } & {
        studio: { type: OptionType.COMPONENT; component: () => ReactNode; };
    };
}

const settings = definePluginSettings(buildSettingsDef() satisfies SettingsDefinition);

function readConfig(): ThemeConfig {
    const out = { ...DEFAULT_CONFIG };
    for (const key of CONFIG_KEYS) {
        const val = settings.store[key];
        if (val !== undefined) {
            (out as Record<string, unknown>)[key] = val;
        }
    }
    return out;
}

function apply() {
    if (!running) return;
    styleEl ??= document.head.appendChild(Object.assign(document.createElement("style"), { id: "vc-material-you" }));
    styleEl.textContent = buildCss({
        config: readConfig(),
        importedFont: fontFace ? FONT_FAMILY : null,
        wallpaperUrl: loadedWallpaper?.dataUrl ?? null
    });
}

function unloadFont() {
    if (fontFace) document.fonts.delete(fontFace);
    fontFace = null;
    loadedFontName = null;
}

async function loadFont(data: ArrayBuffer, fileName: string) {
    const face = await new FontFace(FONT_FAMILY, data).load();
    unloadFont();
    fontFace = face;
    loadedFontName = fileName;
    document.fonts.add(face);
}

async function importFont(file: File) {
    if (!/\.(ttf|otf|woff2)$/i.test(file.name)) throw new Error("Pick a .ttf, .otf or .woff2 file");
    const data = await file.arrayBuffer();
    await loadFont(data, file.name);
    await DataStore.set(FONT_KEY, { fileName: file.name, data } satisfies StoredFont);
    apply();
}

async function removeFont() {
    await DataStore.del(FONT_KEY);
    unloadFont();
    apply();
}

function fileToDataUrl(file: File): Promise<string> {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = () => reject(new Error("Failed to read file"));
        reader.readAsDataURL(file);
    });
}

async function importWallpaper(file: File) {
    if (!file.type.startsWith("image/")) throw new Error("Pick an image file");
    const dataUrl = await fileToDataUrl(file);
    const extractedSeeds = await extractWallpaperSeeds(dataUrl).catch(() => []);
    loadedWallpaper = { dataUrl, extractedSeeds };
    await DataStore.set(WALLPAPER_KEY, loadedWallpaper);
    settings.store.bgMode = "wallpaper";
    if (extractedSeeds[0]) {
        settings.store.color = "custom";
        settings.store.customColor = extractedSeeds[0];
    }
    apply();
}

async function removeWallpaper() {
    await DataStore.del(WALLPAPER_KEY);
    loadedWallpaper = null;
    if (settings.store.bgMode === "wallpaper") {
        settings.store.bgMode = "aurora";
    }
    apply();
}

async function extractPaletteOnly(file: File): Promise<string[]> {
    if (!file.type.startsWith("image/")) throw new Error("Pick an image file");
    const dataUrl = await fileToDataUrl(file);
    const seeds = await extractWallpaperSeeds(dataUrl);
    if (loadedWallpaper) {
        loadedWallpaper = { ...loadedWallpaper, extractedSeeds: seeds };
        await DataStore.set(WALLPAPER_KEY, loadedWallpaper);
    }
    if (seeds[0]) {
        settings.store.color = "custom";
        settings.store.customColor = seeds[0];
        apply();
    }
    return seeds;
}

function MaterialYouStudio() {
    settings.use(CONFIG_KEYS);
    const [, setTick] = useState(0);
    const [extraSeeds, setExtraSeeds] = useState<string[]>(() => loadedWallpaper?.extractedSeeds ?? []);
    const bump = () => setTick(t => t + 1);

    const cfg = readConfig();

    const update = <K extends keyof ThemeConfig>(key: K, value: ThemeConfig[K]) => {
        (settings.store as Record<string, unknown>)[key] = value;
        apply();
    };

    const updateMany = (patch: Partial<ThemeConfig>) => {
        for (const [k, v] of Object.entries(patch)) {
            if (v !== undefined) {
                (settings.store as Record<string, unknown>)[k] = v;
            }
        }
        apply();
    };

    const resetAll = () => {
        updateMany(DEFAULT_CONFIG);
    };

    return (
        <SettingsUI
            cfg={cfg}
            update={update}
            updateMany={updateMany}
            resetAll={resetAll}
            fontName={loadedFontName}
            wallpaperActive={Boolean(loadedWallpaper?.dataUrl)}
            extractedSeeds={extraSeeds.length ? extraSeeds : (loadedWallpaper?.extractedSeeds ?? [])}
            onImportFont={async file => {
                await importFont(file);
                bump();
            }}
            onRemoveFont={async () => {
                await removeFont();
                bump();
            }}
            onImportWallpaper={async file => {
                await importWallpaper(file);
                setExtraSeeds(loadedWallpaper?.extractedSeeds ?? []);
                bump();
            }}
            onRemoveWallpaper={async () => {
                await removeWallpaper();
                bump();
            }}
            onExtractColorsFromImage={async file => {
                const seeds = await extractPaletteOnly(file);
                setExtraSeeds(seeds);
                bump();
            }}
        />
    );
}

const BlurIcon: IconComponent = ({ height = 20, width = 20, className }) => (
    <svg viewBox="0 0 24 24" height={height} width={width} className={className} fill="currentColor">
        <path d="M12 2.7 6.3 8.4a8 8 0 1 0 11.4 0L12 2.7Zm0 2.8 4.3 4.3A6 6 0 0 1 18 14H6a6 6 0 0 1 1.7-4.2L12 5.5Z" />
    </svg>
);

function toggleBlur() {
    settings.store.blur = !settings.store.blur;
    apply();
    showToast({ text: `Blur ${settings.store.blur ? "on" : "off"}`, variant: "success" });
}

function randomizeColor() {
    const pick = SEED_COLORS[Math.floor(Math.random() * SEED_COLORS.length)];
    settings.store.color = pick.id;
    apply();
    showToast({ text: `Material You: ${pick.name}`, variant: "success" });
}

const BlurButton: ChatBarButtonFactory = ({ isMainChat }) => {
    const { blur } = settings.use(["blur"]);
    if (!isMainChat) return null;

    return (
        <ChatBarButton tooltip={blur ? "Turn blur off" : "Turn blur on"} onClick={toggleBlur}>
            <BlurIcon />
        </ChatBarButton>
    );
};

export default definePlugin({
    name: "MaterialYou",
    description: "Material 3 Expressive restyle with Monet color schemes, frosted glass blur, Android controls, wallpapers & custom fonts",
    authors: [{ name: "you", id: 0n }],
    settings,

    chatBarButton: { icon: BlurIcon, render: BlurButton },
    toolboxActions: {
        "Toggle blur": toggleBlur,
        "Randomize Material You color": randomizeColor
    },

    async start() {
        running = true;
        apply();
        try {
            const [storedFont, storedWallpaper] = await Promise.all([
                DataStore.get<StoredFont>(FONT_KEY),
                DataStore.get<StoredWallpaper>(WALLPAPER_KEY)
            ]);
            if (storedWallpaper && running) {
                loadedWallpaper = storedWallpaper;
            }
            if (storedFont && running) {
                await loadFont(storedFont.data, storedFont.fileName);
            }
            if (running && (storedFont || storedWallpaper)) {
                apply();
            }
        } catch (err) {
            console.error("[MaterialYou] stored assets failed to load", err);
        }
    },

    stop() {
        running = false;
        styleEl?.remove();
        styleEl = null;
        unloadFont();
        loadedWallpaper = null;
    }
});
