import { hexFromArgb, Score } from "./mcu";

export const SEEDS = {
    green: "#3b8c4a",
    purple: "#7b4fc9",
    red: "#c0392f",
    blue: "#2f6fd6"
} as const;

export interface SeedColor {
    id: string;
    name: string;
    hex: string;
    group: "Vibrant" | "Pastel" | "Warm" | "Cool" | "Neutral";
}

export const SEED_COLORS: SeedColor[] = [
    // Cool
    { id: "pixelBlue", name: "Pixel Blue", hex: "#4285f4", group: "Cool" },
    { id: "blue", name: "Cobalt", hex: "#2f6fd6", group: "Cool" },
    { id: "sky", name: "Sky", hex: "#38bdf8", group: "Cool" },
    { id: "cyan", name: "Cyan", hex: "#06b6d4", group: "Cool" },
    { id: "teal", name: "Teal", hex: "#0d9488", group: "Cool" },
    { id: "indigo", name: "Indigo", hex: "#4f46e5", group: "Cool" },
    { id: "ocean", name: "Ocean", hex: "#0284c7", group: "Cool" },

    // Vibrant
    { id: "purple", name: "Android Purple", hex: "#7b4fc9", group: "Vibrant" },
    { id: "violet", name: "Electric Violet", hex: "#8b5cf6", group: "Vibrant" },
    { id: "orchid", name: "Orchid", hex: "#c026d3", group: "Vibrant" },
    { id: "magenta", name: "Cyber Pink", hex: "#ec4899", group: "Vibrant" },
    { id: "lime", name: "Neon Lime", hex: "#84cc16", group: "Vibrant" },
    { id: "emerald", name: "Emerald", hex: "#10b981", group: "Vibrant" },
    { id: "green", name: "Android Green", hex: "#3b8c4a", group: "Vibrant" },

    // Warm
    { id: "red", name: "Crimson", hex: "#c0392f", group: "Warm" },
    { id: "coral", name: "Coral", hex: "#f43f5e", group: "Warm" },
    { id: "tangerine", name: "Tangerine", hex: "#f97316", group: "Warm" },
    { id: "amber", name: "Amber", hex: "#f59e0b", group: "Warm" },
    { id: "sunflower", name: "Sunflower", hex: "#eab308", group: "Warm" },
    { id: "terracotta", name: "Terracotta", hex: "#c2410c", group: "Warm" },
    { id: "berry", name: "Berry", hex: "#be185d", group: "Warm" },

    // Pastel
    { id: "lavender", name: "Lavender", hex: "#a78bfa", group: "Pastel" },
    { id: "sakura", name: "Sakura", hex: "#f472b6", group: "Pastel" },
    { id: "peach", name: "Peach", hex: "#fb923c", group: "Pastel" },
    { id: "mint", name: "Mint", hex: "#34d399", group: "Pastel" },
    { id: "matcha", name: "Matcha", hex: "#65a30d", group: "Pastel" },
    { id: "sage", name: "Pixel Sage", hex: "#5a8f7b", group: "Pastel" },
    { id: "periwinkle", name: "Periwinkle", hex: "#818cf8", group: "Pastel" },

    // Neutral
    { id: "sand", name: "Warm Sand", hex: "#a89274", group: "Neutral" },
    { id: "cocoa", name: "Cocoa", hex: "#7c5848", group: "Neutral" },
    { id: "slate", name: "Cool Slate", hex: "#64748b", group: "Neutral" },
    { id: "graphite", name: "Graphite", hex: "#52525b", group: "Neutral" }
];

export type Style =
    | "tonalSpot"
    | "vibrant"
    | "expressive"
    | "rainbow"
    | "fruitSalad"
    | "content"
    | "fidelity"
    | "neutral"
    | "monochrome";

export const STYLE_OPTIONS: { value: Style; label: string; desc: string; }[] = [
    { value: "expressive", label: "Expressive", desc: "Bold Android 16/17 multi-hue accents" },
    { value: "vibrant", label: "Vibrant", desc: "High-chroma playful Material You" },
    { value: "tonalSpot", label: "Tonal Spot", desc: "Classic balanced Pixel palette" },
    { value: "rainbow", label: "Rainbow", desc: "Lively chromatic accents on neutral base" },
    { value: "fruitSalad", label: "Fruit Salad", desc: "Playful dual-tone hue shift" },
    { value: "fidelity", label: "Fidelity", desc: "Matches exact seed chroma & tone" },
    { value: "content", label: "Content", desc: "Adaptive wallpaper-style harmony" },
    { value: "neutral", label: "Neutral", desc: "Soft desaturated calm surfaces" },
    { value: "monochrome", label: "Monochrome", desc: "Pure grayscale Material contrast" }
];

export type SpecVersion = "2025" | "2021";
export type MixMode = "single" | "two" | "three";
export type MixStyle = "harmony" | "blend" | "split";
export type ButtonStyle = "androidExpressive" | "pill" | "tonal" | "outlined" | "discord";
export type BackgroundMode = "ambient" | "aurora" | "gradient" | "solid" | "wallpaper";
export type ScrollbarStyle = "android" | "hidden" | "default";
export type ChatBarStyle = "pill" | "glass" | "docked";
export type IconShape = "circle" | "squircle" | "rounded";
export type MessageBubbleStyle = "none" | "tonal" | "outlined" | "glass";
export type UiDensity = "default" | "comfortable" | "compact";

export interface ThemeConfig {
    color: string;
    customColor: string;
    style: Style;
    specVersion: SpecVersion;
    contrast: number;
    amoled: boolean;
    surfaceTint: number;

    // 2 or 3 Color Mixing
    mixMode: MixMode;
    mixStyle: MixStyle;
    mixColor2: string;
    mixColor3: string;
    mixRatio2: number;
    mixRatio3: number;

    useCustomPrimary: boolean;
    primaryOverride: string;
    useCustomSecondary: boolean;
    secondaryOverride: string;
    useCustomTertiary: boolean;
    tertiaryOverride: string;

    // Blur & Glass
    blur: boolean;
    blurStrength: number;
    blurSaturation: number;
    blurBrightness: number;
    glassOpacity: number;
    panelOpacity: number;
    scrimOpacity: number;
    scrimBlur: number;
    glassBorder: boolean;
    glassHighlight: boolean;
    blurModals: boolean;
    blurPopouts: boolean;
    blurPanels: boolean;
    blurCards: boolean;
    transparentWindow: boolean;

    // Shape, Wavy Sliders & M3 Expressive UI
    roundness: number;
    buttonStyle: ButtonStyle;
    wavySliders: boolean;
    animateWaves: boolean;
    waveAmplitude: number;
    m3Icons: boolean;
    floatingPanels: boolean;
    avatarShape: IconShape;
    serverShape: IconShape;
    borderWidth: number;
    density: UiDensity;
    androidSwitches: boolean;
    androidSliders: boolean;
    androidInputs: boolean;
    androidNavigation: boolean;
    messageBubbles: boolean;
    messageBubbleStyle: MessageBubbleStyle;
    chatBarStyle: ChatBarStyle;
    scrollbarStyle: ScrollbarStyle;
    animations: boolean;

    // Background & Wallpaper
    bgMode: BackgroundMode;
    ambientIntensity: number;
    animateAmbient: boolean;
    gradientColor1: string;
    gradientColor2: string;
    gradientAngle: number;
    wallpaperBlur: number;
    wallpaperDim: number;
    wallpaperOpacity: number;

    // Typography & Custom
    fontPreset: string;
    fontScale: number;
    customCss: string;
}

export const DEFAULT_CONFIG: ThemeConfig = {
    color: "purple",
    customColor: "#ff8800",
    style: "vibrant",
    specVersion: "2025",
    contrast: 0,
    amoled: false,
    surfaceTint: 100,

    mixMode: "single",
    mixStyle: "harmony",
    mixColor2: "#34d399",
    mixColor3: "#ec4899",
    mixRatio2: 50,
    mixRatio3: 45,

    useCustomPrimary: false,
    primaryOverride: "#d0bcff",
    useCustomSecondary: false,
    secondaryOverride: "#4f378b",
    useCustomTertiary: false,
    tertiaryOverride: "#efb8c8",

    blur: true,
    blurStrength: 24,
    blurSaturation: 145,
    blurBrightness: 100,
    glassOpacity: 64,
    panelOpacity: 52,
    scrimOpacity: 32,
    scrimBlur: 0,
    glassBorder: true,
    glassHighlight: true,
    blurModals: true,
    blurPopouts: true,
    blurPanels: true,
    blurCards: true,
    transparentWindow: false,

    roundness: 100,
    buttonStyle: "androidExpressive",
    wavySliders: true,
    animateWaves: true,
    waveAmplitude: 4,
    m3Icons: true,
    floatingPanels: false,
    avatarShape: "circle",
    serverShape: "squircle",
    borderWidth: 1,
    density: "default",
    androidSwitches: true,
    androidSliders: true,
    androidInputs: true,
    androidNavigation: true,
    messageBubbles: false,
    messageBubbleStyle: "tonal",
    chatBarStyle: "pill",
    scrollbarStyle: "android",
    animations: true,

    bgMode: "aurora",
    ambientIntensity: 75,
    animateAmbient: false,
    gradientColor1: "#3b1d6c",
    gradientColor2: "#0f2c4c",
    gradientAngle: 135,
    wallpaperBlur: 0,
    wallpaperDim: 45,
    wallpaperOpacity: 100,

    fontPreset: "robotoFlex",
    fontScale: 100,
    customCss: ""
};

export interface FontPreset {
    id: string;
    label: string;
    stack: string;
}

export const FONT_PRESETS: FontPreset[] = [
    { id: "robotoFlex", label: "Roboto Flex (Android)", stack: '"Roboto Flex", Roboto, "gg sans", sans-serif' },
    { id: "googleSans", label: "Google Sans / Product", stack: '"Google Sans", "Plus Jakarta Sans", Roboto, "gg sans", sans-serif' },
    { id: "inter", label: "Inter Clean", stack: 'Inter, "gg sans", sans-serif' },
    { id: "poppins", label: "Poppins Rounded", stack: 'Poppins, "gg sans", sans-serif' },
    { id: "nunito", label: "Nunito Soft", stack: 'Nunito, "gg sans", sans-serif' },
    { id: "jetbrains", label: "JetBrains Mono", stack: '"JetBrains Mono", monospace' },
    { id: "system", label: "System Default", stack: 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif' },
    { id: "discord", label: "Discord Original (gg sans)", stack: '"gg sans", "Noto Sans", sans-serif' }
];

export interface ThemePreset {
    id: string;
    name: string;
    subtitle: string;
    preview: [string, string, string];
    patch: Partial<ThemeConfig>;
}

export const THEME_PRESETS: ThemePreset[] = [
    {
        id: "pixelExpressive",
        name: "Pixel 17 Expressive",
        subtitle: "2025 M3 Expressive · Dual mint & violet mix",
        preview: ["#7b4fc9", "#34d399", "#efb8c8"],
        patch: {
            color: "purple",
            style: "expressive",
            specVersion: "2025",
            mixMode: "two",
            mixStyle: "harmony",
            mixColor2: "#34d399",
            mixRatio2: 55,
            amoled: false,
            blur: true,
            blurStrength: 26,
            blurSaturation: 150,
            glassOpacity: 62,
            panelOpacity: 50,
            scrimOpacity: 30,
            roundness: 110,
            wavySliders: true,
            m3Icons: true,
            buttonStyle: "androidExpressive",
            bgMode: "aurora",
            ambientIntensity: 80
        }
    },
    {
        id: "triBlendNebula",
        name: "Tri-Color Nebula",
        subtitle: "3-color mix · Violet, cyan & coral glass",
        preview: ["#8b5cf6", "#06b6d4", "#f43f5e"],
        patch: {
            color: "violet",
            style: "expressive",
            specVersion: "2025",
            mixMode: "three",
            mixStyle: "split",
            mixColor2: "#06b6d4",
            mixColor3: "#f43f5e",
            mixRatio2: 65,
            mixRatio3: 60,
            blur: true,
            blurStrength: 30,
            blurSaturation: 165,
            glassOpacity: 58,
            floatingPanels: true,
            avatarShape: "squircle",
            bgMode: "aurora",
            ambientIntensity: 88
        }
    },
    {
        id: "frostedCrystal",
        name: "Crystal Glass",
        subtitle: "Ultra-clear frosted modals & cobalt glow",
        preview: ["#4285f4", "#1e3a5f", "#38bdf8"],
        patch: {
            color: "pixelBlue",
            style: "vibrant",
            specVersion: "2025",
            mixMode: "single",
            amoled: false,
            blur: true,
            blurStrength: 34,
            blurSaturation: 175,
            glassOpacity: 52,
            panelOpacity: 42,
            scrimOpacity: 22,
            glassBorder: true,
            glassHighlight: true,
            roundness: 115,
            bgMode: "aurora",
            ambientIntensity: 90
        }
    },
    {
        id: "amoledNeon",
        name: "AMOLED Velvet",
        subtitle: "Pure black OLED surfaces + vibrant violet & pink",
        preview: ["#8b5cf6", "#000000", "#ec4899"],
        patch: {
            color: "violet",
            style: "vibrant",
            specVersion: "2025",
            mixMode: "two",
            mixStyle: "split",
            mixColor2: "#ec4899",
            amoled: true,
            blur: true,
            blurStrength: 24,
            blurSaturation: 160,
            glassOpacity: 68,
            panelOpacity: 58,
            scrimOpacity: 40,
            roundness: 105,
            bgMode: "ambient",
            ambientIntensity: 60
        }
    },
    {
        id: "sakuraDream",
        name: "Sakura Bloom",
        subtitle: "Soft rose, lavender & peach tri-mix",
        preview: ["#f472b6", "#a78bfa", "#fb923c"],
        patch: {
            color: "sakura",
            style: "fruitSalad",
            specVersion: "2025",
            mixMode: "three",
            mixStyle: "harmony",
            mixColor2: "#a78bfa",
            mixColor3: "#fb923c",
            amoled: false,
            blur: true,
            blurStrength: 28,
            blurSaturation: 155,
            glassOpacity: 60,
            panelOpacity: 48,
            scrimOpacity: 28,
            roundness: 125,
            messageBubbles: true,
            messageBubbleStyle: "glass",
            bgMode: "aurora",
            ambientIntensity: 85
        }
    },
    {
        id: "matchaCalm",
        name: "Matcha Garden",
        subtitle: "Warm earthy green & mint · Tonal Spot",
        preview: ["#65a30d", "#2c3a1a", "#34d399"],
        patch: {
            color: "matcha",
            style: "tonalSpot",
            specVersion: "2025",
            mixMode: "two",
            mixStyle: "blend",
            mixColor2: "#34d399",
            mixRatio2: 35,
            amoled: false,
            blur: true,
            blurStrength: 20,
            blurSaturation: 130,
            glassOpacity: 68,
            panelOpacity: 58,
            roundness: 100,
            bgMode: "ambient",
            ambientIntensity: 65
        }
    },
    {
        id: "monochromeClean",
        name: "Nothing / Mono",
        subtitle: "Minimalist high-contrast monochrome glass",
        preview: ["#ffffff", "#27272a", "#a1a1aa"],
        patch: {
            color: "graphite",
            style: "monochrome",
            specVersion: "2021",
            mixMode: "single",
            contrast: 0.3,
            amoled: true,
            blur: true,
            blurStrength: 22,
            blurSaturation: 100,
            glassOpacity: 72,
            panelOpacity: 64,
            roundness: 85,
            bgMode: "solid"
        }
    },
    {
        id: "oceanMist",
        name: "Oceanic Mist",
        subtitle: "Deep teal, cyan & indigo frosted glass",
        preview: ["#06b6d4", "#0f3847", "#4f46e5"],
        patch: {
            color: "cyan",
            style: "rainbow",
            specVersion: "2021",
            mixMode: "two",
            mixStyle: "harmony",
            mixColor2: "#4f46e5",
            mixRatio2: 50,
            amoled: false,
            blur: true,
            blurStrength: 30,
            blurSaturation: 150,
            glassOpacity: 60,
            panelOpacity: 48,
            roundness: 105,
            bgMode: "aurora",
            ambientIntensity: 80
        }
    }
];

export function resolveSeedHex(colorId: string, customColor: string): string {
    if (colorId === "custom") {
        return /^#[0-9a-f]{6}$/i.test(customColor) ? customColor : SEEDS.purple;
    }
    const found = SEED_COLORS.find(c => c.id === colorId);
    if (found) return found.hex;
    return SEEDS[colorId as keyof typeof SEEDS] ?? SEEDS.purple;
}

function parseHexRgb(hex: string): [number, number, number] {
    const clean = /^#[0-9a-f]{6}$/i.test(hex) ? hex.slice(1) : "7b4fc9";
    return [
        parseInt(clean.slice(0, 2), 16),
        parseInt(clean.slice(2, 4), 16),
        parseInt(clean.slice(4, 6), 16)
    ];
}

function toHexRgb(r: number, g: number, b: number): string {
    const clamp = (n: number) => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, "0");
    return `#${clamp(r)}${clamp(g)}${clamp(b)}`;
}

export function mixHexColors(hexes: string[], weights: number[]): string {
    let total = 0;
    let r = 0;
    let g = 0;
    let b = 0;
    for (let i = 0; i < hexes.length; i++) {
        const w = Math.max(0, weights[i] ?? 0);
        if (w <= 0) continue;
        const [cr, cg, cb] = parseHexRgb(hexes[i]);
        r += cr * w;
        g += cg * w;
        b += cb * w;
        total += w;
    }
    if (total <= 0) return hexes[0] ?? "#7b4fc9";
    return toHexRgb(r / total, g / total, b / total);
}

export async function extractWallpaperSeeds(dataUrl: string): Promise<string[]> {
    const img = new Image();
    img.src = dataUrl;
    await new Promise<void>((resolve, reject) => {
        img.onload = () => resolve();
        img.onerror = () => reject(new Error("Failed to decode image"));
    });

    const size = 96;
    const canvas = document.createElement("canvas");
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext("2d");
    if (!ctx) return [];

    ctx.drawImage(img, 0, 0, size, size);
    const { data } = ctx.getImageData(0, 0, size, size);
    const counts = new Map<number, number>();

    for (let i = 0; i < data.length; i += 4) {
        if (data[i + 3] < 128) continue;
        const r = data[i] & 0xf8;
        const g = data[i + 1] & 0xf8;
        const b = data[i + 2] & 0xf8;
        const argb = (0xff << 24) | (r << 16) | (g << 8) | b;
        counts.set(argb, (counts.get(argb) ?? 0) + 1);
    }

    const scored = Score.score(counts, { desired: 5, filter: true });
    return scored.map(hexFromArgb);
}
