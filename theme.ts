import { DynamicScheme, Hct, hexFromArgb, TonalPalette, Variant } from "./mcu";
import { FONT_PRESETS, mixHexColors, MixMode, MixStyle, resolveSeedHex, Style, ThemeConfig } from "./palettes";

const VARIANT_MAP: Record<Style, number> = {
    monochrome: Variant.MONOCHROME,
    neutral: Variant.NEUTRAL,
    tonalSpot: Variant.TONAL_SPOT,
    vibrant: Variant.VIBRANT,
    expressive: Variant.EXPRESSIVE,
    fidelity: Variant.FIDELITY,
    content: Variant.CONTENT,
    rainbow: Variant.RAINBOW,
    fruitSalad: Variant.FRUIT_SALAD
};

const ROLES = [
    "primary", "onPrimary", "primaryContainer", "onPrimaryContainer",
    "secondary", "onSecondary", "secondaryContainer", "onSecondaryContainer",
    "tertiary", "onTertiary", "tertiaryContainer", "onTertiaryContainer",
    "surface", "surfaceDim", "surfaceBright",
    "onSurface", "onSurfaceVariant", "outline", "outlineVariant",
    "surfaceContainerLowest", "surfaceContainerLow", "surfaceContainer",
    "surfaceContainerHigh", "surfaceContainerHighest",
    "error", "onError", "errorContainer", "onErrorContainer",
    "inverseSurface", "inverseOnSurface", "inversePrimary"
] as const;

export type Palette = Record<typeof ROLES[number], string>;

export interface PaletteOptions {
    seed: string;
    style: Style;
    dark: boolean;
    contrast?: number;
    specVersion?: "2025" | "2021";
    amoled?: boolean;
    surfaceTint?: number;
    mixMode?: MixMode;
    mixStyle?: MixStyle;
    mixColor2?: string;
    mixColor3?: string;
    mixRatio2?: number;
    mixRatio3?: number;
    primaryOverride?: string | null;
    secondaryOverride?: string | null;
    tertiaryOverride?: string | null;
}

function applyAccentOverride(p: Palette, role: "primary" | "secondary" | "tertiary", hex: string, dark: boolean) {
    if (!/^#[0-9a-f]{6}$/i.test(hex)) return;
    const tonal = TonalPalette.fromInt(parseInt(hex.slice(1), 16) | 0xff000000);
    if (role === "primary") {
        p.primary = hexFromArgb(tonal.tone(dark ? 80 : 40));
        p.onPrimary = hexFromArgb(tonal.tone(dark ? 20 : 100));
        p.primaryContainer = hexFromArgb(tonal.tone(dark ? 30 : 90));
        p.onPrimaryContainer = hexFromArgb(tonal.tone(dark ? 90 : 10));
    } else if (role === "secondary") {
        p.secondary = hexFromArgb(tonal.tone(dark ? 80 : 40));
        p.onSecondary = hexFromArgb(tonal.tone(dark ? 20 : 100));
        p.secondaryContainer = hexFromArgb(tonal.tone(dark ? 30 : 90));
        p.onSecondaryContainer = hexFromArgb(tonal.tone(dark ? 90 : 10));
    } else {
        p.tertiary = hexFromArgb(tonal.tone(dark ? 80 : 40));
        p.onTertiary = hexFromArgb(tonal.tone(dark ? 20 : 100));
        p.tertiaryContainer = hexFromArgb(tonal.tone(dark ? 30 : 90));
        p.onTertiaryContainer = hexFromArgb(tonal.tone(dark ? 90 : 10));
    }
}

export function palette(seedOrOpts: string | PaletteOptions, style: Style = "vibrant", dark = true): Palette {
    const opts: PaletteOptions = typeof seedOrOpts === "string"
        ? { seed: seedOrOpts, style, dark }
        : seedOrOpts;

    const mixMode = opts.mixMode ?? "single";
    const mixStyle = opts.mixStyle ?? "harmony";
    const color2 = opts.mixColor2 && /^#[0-9a-f]{6}$/i.test(opts.mixColor2) ? opts.mixColor2 : opts.seed;
    const color3 = opts.mixColor3 && /^#[0-9a-f]{6}$/i.test(opts.mixColor3) ? opts.mixColor3 : color2;
    const w2 = (opts.mixRatio2 ?? 50) / 100;
    const w3 = (opts.mixRatio3 ?? 45) / 100;

    let effectiveSeed = opts.seed;
    if (mixMode === "two" && mixStyle === "blend") {
        effectiveSeed = mixHexColors([opts.seed, color2], [1 - w2 * 0.5, w2]);
    } else if (mixMode === "three" && mixStyle === "blend") {
        effectiveSeed = mixHexColors([opts.seed, color2, color3], [1, w2, w3]);
    }

    const variant = VARIANT_MAP[opts.style] ?? Variant.VIBRANT;
    const hct = Hct.fromInt(parseInt(effectiveSeed.replace("#", ""), 16) | 0xff000000);
    const scheme = new DynamicScheme({
        sourceColorHct: hct,
        variant,
        contrastLevel: opts.contrast ?? 0,
        isDark: opts.dark,
        specVersion: opts.specVersion ?? "2025",
        platform: "phone"
    });

    const out = Object.fromEntries(ROLES.map(r => [r, hexFromArgb(scheme[r])])) as Palette;

    // 2-color and 3-color mixing across Material tonal roles
    if (mixMode === "two") {
        if (mixStyle === "split") {
            applyAccentOverride(out, "secondary", color2, opts.dark);
            applyAccentOverride(out, "tertiary", mixHexColors([opts.seed, color2], [0.4, 0.6]), opts.dark);
        } else if (mixStyle === "harmony") {
            const secHex = mixHexColors([out.primary, color2], [1 - w2, w2]);
            const terHex = mixHexColors([out.tertiary, color2], [0.35, 0.65]);
            applyAccentOverride(out, "secondary", secHex, opts.dark);
            applyAccentOverride(out, "tertiary", terHex, opts.dark);
        } else if (mixStyle === "blend") {
            applyAccentOverride(out, "tertiary", mixHexColors([effectiveSeed, color2], [0.3, 0.7]), opts.dark);
        }
    } else if (mixMode === "three") {
        if (mixStyle === "split") {
            applyAccentOverride(out, "secondary", color2, opts.dark);
            applyAccentOverride(out, "tertiary", color3, opts.dark);
        } else if (mixStyle === "harmony") {
            const secHex = mixHexColors([out.primary, color2], [1 - w2 * 0.85, w2]);
            const terHex = mixHexColors([out.tertiary, color3], [1 - w3 * 0.85, w3]);
            applyAccentOverride(out, "secondary", secHex, opts.dark);
            applyAccentOverride(out, "tertiary", terHex, opts.dark);
        } else if (mixStyle === "blend") {
            applyAccentOverride(out, "secondary", mixHexColors([effectiveSeed, color2], [0.4, 0.6]), opts.dark);
            applyAccentOverride(out, "tertiary", mixHexColors([effectiveSeed, color3], [0.35, 0.65]), opts.dark);
        }
    }

    // Surface tint adjustment: blends surface roles toward neutral or richer seed tint
    const tintPct = opts.surfaceTint ?? 100;
    if (tintPct !== 100 && !opts.amoled) {
        const neutralTone = opts.dark ? "#121214" : "#f7f7f9";
        const surfaceRoles = [
            "surface", "surfaceContainerLowest", "surfaceContainerLow",
            "surfaceContainer", "surfaceContainerHigh", "surfaceContainerHighest"
        ] as const;
        if (tintPct < 100) {
            const keep = tintPct / 100;
            for (const sr of surfaceRoles) {
                out[sr] = mixHexColors([neutralTone, out[sr]], [1 - keep, keep]);
            }
        } else {
            const boost = (tintPct - 100) / 100;
            for (const sr of surfaceRoles) {
                out[sr] = mixHexColors([out[sr], out.primaryContainer], [1, boost * 0.32]);
            }
        }
    }

    if (opts.amoled && opts.dark) {
        out.surfaceContainerLowest = "#000000";
        out.surface = "#040406";
        out.surfaceDim = "#000000";
        out.surfaceContainerLow = "#0a0a0e";
        out.surfaceContainer = "#111117";
        out.surfaceContainerHigh = "#181820";
        out.surfaceContainerHighest = "#22222c";
    }

    if (opts.primaryOverride) applyAccentOverride(out, "primary", opts.primaryOverride, opts.dark);
    if (opts.secondaryOverride) applyAccentOverride(out, "secondary", opts.secondaryOverride, opts.dark);
    if (opts.tertiaryOverride) applyAccentOverride(out, "tertiary", opts.tertiaryOverride, opts.dark);

    return out;
}

const SOLID_MAP: [value: (p: Palette) => string, names: string][] = [
    [p => p.surfaceContainerLowest, "background-base-lowest background-tertiary bg-base-tertiary"],
    [p => p.surfaceContainerLow, "background-base-lower background-secondary bg-base-secondary background-secondary-alt custom-channel-members-bg"],
    [p => p.surface, "background-base-low background-primary bg-base-primary chat-background-default"],
    [p => p.surfaceContainer, "background-surface-high background-surface-higher modal-background channeltextarea-background chat-background input-background input-background-default card-background-default card-primary-bg"],
    [p => p.surfaceContainerHigh, "background-surface-highest background-floating modal-footer-background bg-surface-overlay"],
    [p => p.surfaceContainerHighest, "background-mod-subtle background-mod-normal background-modifier-hover bg-mod-subtle bg-mod-normal interactive-background-hover"],
    [p => p.secondaryContainer, "background-mod-strong background-modifier-selected background-modifier-active bg-mod-strong interactive-background-selected interactive-background-active"],
    [p => p.onSurface, "text-default text-normal text-primary header-primary text-strong interactive-text-hover interactive-text-active interactive-hover interactive-active interactive-icon-active mobile-text-heading-primary"],
    [p => p.onSurfaceVariant, "text-muted text-secondary text-subtle header-secondary channels-default interactive-text-default interactive-normal channel-icon icon-default icon-subtle icon-muted"],
    [p => p.outline, "interactive-muted interactive-text-muted input-placeholder-text-default"],
    [p => p.outlineVariant, "border-subtle border-normal border-faint border-muted app-frame-border"],
    [p => p.primary, "brand-500 brand-experiment text-brand text-link control-primary-background-default control-brand-foreground mention-foreground"],
    [p => p.onPrimary, "control-primary-text-default"],
    [p => p.primaryContainer, "brand-560 brand-600 control-primary-background-hover control-primary-background-active mention-background"],
    [p => p.secondaryContainer, "control-secondary-background-default"],
    [p => p.onSecondaryContainer, "control-secondary-text-default"],
    [p => p.error, "status-danger text-feedback-critical control-critical-primary-background-default"],
    [p => p.onError, "control-critical-primary-text-default"],
    [p => p.errorContainer, "control-critical-secondary-background-default"],
    [p => p.onErrorContainer, "control-critical-secondary-text-default"]
];

function variables(p: Palette, cfg: ThemeConfig) {
    const discord = SOLID_MAP.flatMap(([value, names]) => names.split(" ").map(n => `--${n}:${value(p)}!important;`));
    const own = ROLES.map(r => `--md-${r}:${p[r]};`);

    if (cfg.blur) {
        const glass = (role: keyof Palette, pct: number) => `color-mix(in srgb, var(--md-${role}) ${pct}%, transparent)`;
        if (cfg.blurModals) {
            discord.push(
                `--modal-background:${glass("surfaceContainerHigh", cfg.glassOpacity)}!important;`,
                `--modal-footer-background:${glass("surfaceContainer", Math.max(15, cfg.glassOpacity - 12))}!important;`,
                `--background-floating:${glass("surfaceContainerHigh", cfg.glassOpacity)}!important;`,
                `--bg-surface-overlay:${glass("surfaceContainerHigh", cfg.glassOpacity)}!important;`
            );
        }
        if (cfg.blurCards) {
            discord.push(
                `--card-background-default:${glass("surfaceContainer", Math.min(85, cfg.panelOpacity + 12))}!important;`,
                `--card-primary-bg:${glass("surfaceContainer", Math.min(85, cfg.panelOpacity + 12))}!important;`,
                `--channeltextarea-background:${glass("surfaceContainerHigh", Math.min(88, cfg.panelOpacity + 16))}!important;`,
                `--background-surface-high:${glass("surfaceContainer", Math.min(85, cfg.panelOpacity + 12))}!important;`,
                `--background-surface-higher:${glass("surfaceContainerHigh", cfg.glassOpacity)}!important;`,
                `--background-surface-highest:${glass("surfaceContainerHighest", Math.min(88, cfg.glassOpacity + 8))}!important;`
            );
        }
    }

    return own.concat(discord).join("");
}

/** Matches Discord's hashed CSS module classes, e.g. c("menu") -> [class*="menu_"] */
const c = (name: string) => `[class*="${name}_"]`;

export interface BuildOptions {
    config: ThemeConfig;
    importedFont: string | null;
    wallpaperUrl: string | null;
}

export function buildPaletteFromConfig(cfg: ThemeConfig, dark: boolean): Palette {
    return palette({
        seed: resolveSeedHex(cfg.color, cfg.customColor),
        style: cfg.style,
        dark,
        contrast: cfg.contrast,
        specVersion: cfg.specVersion,
        amoled: cfg.amoled,
        surfaceTint: cfg.surfaceTint,
        mixMode: cfg.mixMode,
        mixStyle: cfg.mixStyle,
        mixColor2: cfg.mixColor2,
        mixColor3: cfg.mixColor3,
        mixRatio2: cfg.mixRatio2,
        mixRatio3: cfg.mixRatio3,
        primaryOverride: cfg.useCustomPrimary ? cfg.primaryOverride : null,
        secondaryOverride: cfg.useCustomSecondary ? cfg.secondaryOverride : null,
        tertiaryOverride: cfg.useCustomTertiary ? cfg.tertiaryOverride : null
    });
}

function buildWavyMaskDataUri(amplitude: number): string {
    const a = Math.max(1.5, Math.min(7, amplitude));
    const h = 16;
    const mid = h / 2;
    const w = 24;
    const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='${w}' height='${h}' viewBox='0 0 ${w} ${h}'><path d='M0 ${mid} Q ${w * 0.25} ${mid - a} ${w * 0.5} ${mid} T ${w} ${mid}' fill='none' stroke='white' stroke-width='4' stroke-linecap='round'/></svg>`;
    return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
}

function buildBackgroundCss(cfg: ThemeConfig, wallpaperUrl: string | null): string {
    const intensity = Math.round(cfg.ambientIntensity);
    const mix = (role: string, pct: number) => `color-mix(in srgb, var(--md-${role}) ${Math.round(pct * intensity / 100)}%, transparent)`;

    let bgLayer = "background: var(--md-surface) !important;";
    let bgExtra = "";

    if (cfg.bgMode === "ambient") {
        bgLayer = `
            background:
                radial-gradient(circle at 14% 20%, ${mix("primaryContainer", 85)}, transparent 48%),
                radial-gradient(circle at 86% 80%, ${mix("tertiaryContainer", 80)}, transparent 48%),
                var(--md-surface) !important;
        `;
    } else if (cfg.bgMode === "aurora") {
        bgLayer = `
            background:
                radial-gradient(ellipse 65% 55% at 10% 15%, ${mix("primaryContainer", 92)}, transparent 58%),
                radial-gradient(ellipse 60% 55% at 88% 18%, ${mix("secondaryContainer", 85)}, transparent 55%),
                radial-gradient(ellipse 65% 60% at 82% 88%, ${mix("tertiaryContainer", 90)}, transparent 58%),
                radial-gradient(ellipse 55% 50% at 18% 85%, ${mix("primary", 35)}, transparent 55%),
                var(--md-surface) !important;
        `;
    } else if (cfg.bgMode === "gradient") {
        bgLayer = `background: linear-gradient(${cfg.gradientAngle}deg, ${cfg.gradientColor1}, ${cfg.gradientColor2}) !important;`;
    } else if (cfg.bgMode === "wallpaper" && wallpaperUrl) {
        const safeUrl = wallpaperUrl.replace(/["\\]/g, "\\$&");
        const dim = (cfg.wallpaperDim / 100).toFixed(2);
        const op = (cfg.wallpaperOpacity / 100).toFixed(2);
        bgLayer = "background: var(--md-surface) !important;";
        bgExtra = `
            ${c("appMount")}::before {
                content: "";
                position: fixed;
                inset: -${Math.max(0, cfg.wallpaperBlur * 2)}px;
                z-index: 0;
                pointer-events: none;
                background-image: linear-gradient(rgba(0,0,0,${dim}), rgba(0,0,0,${dim})), url("${safeUrl}");
                background-size: cover;
                background-position: center;
                opacity: ${op};
                filter: blur(${cfg.wallpaperBlur}px);
            }
        `;
    }

    if (cfg.transparentWindow) {
        bgLayer = "background: transparent !important;";
        bgExtra = "";
    }

    const animCss = cfg.animateAmbient && cfg.bgMode !== "solid" && cfg.bgMode !== "wallpaper" && !cfg.transparentWindow
        ? `
        @keyframes my-aurora-drift {
            0%, 100% { filter: hue-rotate(0deg) saturate(1); }
            50% { filter: hue-rotate(14deg) saturate(1.12); }
        }
        ${c("appMount")}::before {
            content: "";
            position: fixed;
            inset: 0;
            z-index: 0;
            pointer-events: none;
            ${bgLayer}
            animation: my-aurora-drift 16s ease-in-out infinite;
        }
        `
        : "";

    return `
        html, body, #app-mount, ${c("appMount")} {
            ${cfg.animateAmbient ? "background: var(--md-surface) !important;" : bgLayer}
            position: relative;
        }
        ${bgExtra}
        ${animCss}
        ${c("appMount")} > * {
            position: relative;
            z-index: 1;
        }
    `;
}

function buildBlurCss(cfg: ThemeConfig): string {
    if (!cfg.blur) return "";

    const glass = (role: string, pct: number) => `color-mix(in srgb, var(--md-${role}) ${pct}%, transparent)`;
    const blurVal = `${cfg.blurStrength}px`;
    const filterVal = `blur(${blurVal}) saturate(${cfg.blurSaturation}%) brightness(${cfg.blurBrightness}%)`;
    const borderCss = cfg.glassBorder
        ? `border: ${cfg.borderWidth}px solid color-mix(in srgb, var(--md-outlineVariant) 55%, transparent) !important;`
        : "";
    const highlightCss = cfg.glassHighlight
        ? `box-shadow: inset 0 1px 0 color-mix(in srgb, #ffffff 12%, transparent), 0 18px 48px color-mix(in srgb, #000000 38%, transparent) !important;`
        : `box-shadow: 0 18px 48px color-mix(in srgb, #000000 38%, transparent) !important;`;

    let css = `
        :root {
            --md-blur: ${blurVal};
            --md-blur-saturate: ${cfg.blurSaturation}%;
            --md-glass-opacity: ${cfg.glassOpacity}%;
            --md-panel-opacity: ${cfg.panelOpacity}%;
            --md-scrim-opacity: ${cfg.scrimOpacity}%;
        }

        /* Clear intermediate opaque wrappers so background & underlying layers remain visible */
        ${c("bg")}, ${c("app")}, ${c("layers")}, ${c("layer")}, ${c("base")}, ${c("page")},
        ${c("content")}${c("content")}:not([role="dialog"]):not([data-mana-component="modal"]):not(.vc-settings-modal-content),
        ${c("tabBody")}, ${c("container")}[class*="container_"]:not([role="dialog"]):not([data-mana-component="modal"]):not(${c("panels")}):not(${c("chat")}):not(${c("sidebar")}) {
            background-color: transparent !important;
        }
    `;

    if (cfg.blurModals) {
        css += `
        ${c("backdrop")}${c("backdrop")} {
            background: color-mix(in srgb, var(--md-surfaceContainerLowest) ${cfg.scrimOpacity}%, transparent) !important;
            opacity: 1 !important;
            ${cfg.scrimBlur > 0 ? `backdrop-filter: blur(${cfg.scrimBlur}px) !important; -webkit-backdrop-filter: blur(${cfg.scrimBlur}px) !important;` : ""}
        }

        [role="dialog"],
        [data-mana-component="modal"],
        [data-mana-component="layer-modal"],
        ${c("root")}[role="dialog"],
        ${c("modal")}${c("root")},
        ${c("focusLock")} > ${c("root")},
        ${c("quickswitcher")},
        ${c("standardSidebarView")} {
            background: ${glass("surfaceContainerHigh", cfg.glassOpacity)} !important;
            backdrop-filter: ${filterVal} !important;
            -webkit-backdrop-filter: ${filterVal} !important;
            ${borderCss}
            ${highlightCss}
        }

        [role="dialog"] > ${c("root")},
        [role="dialog"] > ${c("container")},
        [role="dialog"] ${c("header")}:not(.my-header-keep),
        [role="dialog"] ${c("footer")},
        [role="dialog"] ${c("modalBody")},
        [role="dialog"] ${c("scrollerBase")},
        [data-mana-component="modal"] ${c("header")},
        [data-mana-component="modal"] ${c("footer")},
        [data-mana-component="modal"] ${c("scrollerBase")},
        [data-mana-component="layer-modal"] ${c("standardSidebarView")},
        ${c("standardSidebarView")} ${c("contentRegion")},
        ${c("standardSidebarView")} ${c("contentRegionScroller")},
        ${c("standardSidebarView")} ${c("sidebarRegionScroller")},
        .vc-settings-modal-content {
            background: transparent !important;
            background-color: transparent !important;
        }

        ${c("standardSidebarView")} ${c("sidebarRegion")} {
            background: ${glass("surfaceContainerLow", Math.max(18, cfg.panelOpacity - 12))} !important;
        }
        `;
    }

    if (cfg.blurPopouts) {
        css += `
        ${c("menu")}[role="menu"],
        ${c("submenu")},
        ${c("userPopoutOuter")},
        ${c("user-profile-popout")},
        ${c("user-profile-modal")},
        ${c("popout")}:not(${c("popoutHero")}),
        ${c("drawerSizingWrapper")},
        ${c("contentWrapper")}${c("drawerSizingWrapper")},
        ${c("emojiPicker")},
        ${c("autocomplete")},
        ${c("messagesPopoutWrap")},
        ${c("recentMentionsPopout")},
        ${c("searchResultsWrap")},
        ${c("rtcConnectionStatus")},
        ${c("streamPreview")},
        ${c("tooltip")},
        .vc-notification-root {
            background: ${glass("surfaceContainerHigh", Math.min(92, cfg.glassOpacity + 6))} !important;
            backdrop-filter: ${filterVal} !important;
            -webkit-backdrop-filter: ${filterVal} !important;
            ${borderCss}
            ${highlightCss}
        }
        `;
    }

    if (cfg.blurPanels) {
        css += `
        ${c("guilds")},
        ${c("sidebarList")},
        ${c("sidebar")},
        ${c("privateChannels")},
        ${c("panels")} {
            background: ${glass("surfaceContainerLow", cfg.panelOpacity)} !important;
        }

        ${c("chat")},
        ${c("chatContent")},
        ${c("members")},
        ${c("membersWrap")},
        ${c("nowPlayingColumn")},
        ${c("peopleColumn")},
        ${c("container")}${c("themed")} {
            background: ${glass("surface", Math.max(15, cfg.panelOpacity - 8))} !important;
        }

        ${c("title")}${c("container")},
        ${c("bar")}${c("base")} {
            background: ${glass("surfaceContainerLowest", Math.min(85, cfg.panelOpacity + 10))} !important;
        }
        `;
    }

    if (cfg.blurCards) {
        css += `
        ${c("channelTextArea")} ${c("scrollableContainer")} {
            background: ${glass("surfaceContainerHigh", Math.min(88, cfg.glassOpacity + 8))} !important;
            backdrop-filter: ${filterVal} !important;
            -webkit-backdrop-filter: ${filterVal} !important;
            ${borderCss}
        }

        .vc-addon-card,
        ${c("card")}${c("card")}:not([role="dialog"]) {
            background: ${glass("surfaceContainer", Math.min(86, cfg.panelOpacity + 14))} !important;
            ${borderCss}
        }
        `;
    }

    return css;
}

function buildControlsCss(cfg: ThemeConfig, r: (px: number) => string): string {
    let css = "";
    const spring = cfg.animations ? "cubic-bezier(0.2, 0, 0, 1)" : "linear";
    const dur = cfg.animations ? ".22s" : "0s";

    if (cfg.buttonStyle !== "discord") {
        const radius = cfg.buttonStyle === "androidExpressive" || cfg.buttonStyle === "pill" || cfg.buttonStyle === "tonal" || cfg.buttonStyle === "outlined"
            ? "9999px"
            : r(16);

        css += `
        button${c("button")}:not(${c("lookBlank")}):not(${c("lookLink")}):not([aria-haspopup="grid"]),
        [data-mana-component="button"]:not([class*="iconOnly"]):not([class*="link"]),
        .vc-btn-base:not(.vc-btn-iconOnly):not(.vc-btn-link):not(.vc-btn-none) {
            border-radius: ${radius} !important;
            font-weight: 600 !important;
            letter-spacing: 0.01em !important;
            transition: border-radius ${dur} ${spring}, transform 0.16s ${spring}, background-color 0.16s ease, box-shadow 0.18s ease, filter 0.15s ease !important;
        }
        button${c("button")}:not(${c("lookBlank")}):not(${c("lookLink")}):hover,
        [data-mana-component="button"]:not([class*="iconOnly"]):hover,
        .vc-btn-base:not(.vc-btn-iconOnly):not(.vc-btn-none):hover {
            filter: brightness(1.08);
            box-shadow: 0 2px 10px color-mix(in srgb, var(--md-primary) 24%, transparent);
        }
        `;

        if (cfg.buttonStyle === "androidExpressive") {
            css += `
            button${c("button")}:not(${c("lookBlank")}):not(${c("lookLink")}):active,
            [data-mana-component="button"]:not([class*="iconOnly"]):active,
            .vc-btn-base:not(.vc-btn-iconOnly):active {
                border-radius: ${r(12)} !important;
                transform: scale(0.97);
            }
            `;
        } else if (cfg.buttonStyle === "tonal") {
            css += `
            .vc-btn-secondary,
            button${c("lookFilled")}${c("colorPrimary")} {
                background: var(--md-secondaryContainer) !important;
                color: var(--md-onSecondaryContainer) !important;
            }
            `;
        } else if (cfg.buttonStyle === "outlined") {
            css += `
            .vc-btn-secondary,
            button${c("lookOutlined")} {
                background: transparent !important;
                border: ${Math.max(1, cfg.borderWidth)}px solid var(--md-outline) !important;
                color: var(--md-primary) !important;
            }
            `;
        }
    }

    if (cfg.androidSwitches) {
        css += `
        .vc-switch-container {
            width: 52px !important;
            height: 32px !important;
            border-radius: 9999px !important;
            background: var(--md-surfaceContainerHighest) !important;
            border: 2px solid var(--md-outline) !important;
            transition: background-color ${dur} ${spring}, border-color ${dur} ${spring} !important;
        }
        .vc-switch-container.vc-switch-checked {
            background: var(--md-primary) !important;
            border-color: var(--md-primary) !important;
        }
        .vc-switch-slider {
            width: 24px !important;
            height: 24px !important;
            margin: 2px !important;
            transition: transform ${dur} ${spring} !important;
        }
        .vc-switch-container.vc-switch-checked .vc-switch-slider {
            transform: translateX(20px) !important;
        }
        .vc-switch-container:not(.vc-switch-checked) .vc-switch-slider {
            transform: translateX(0px) scale(0.75) !important;
        }
        ${c("container")}[class*="checked_"] {
            background-color: var(--md-primary) !important;
        }
        `;
    }

    if (cfg.androidSliders) {
        const waveMask = cfg.wavySliders ? buildWavyMaskDataUri(cfg.waveAmplitude) : "";
        css += `
        ${c("slider")} ${c("bar")} {
            height: ${cfg.wavySliders ? 14 : 10}px !important;
            border-radius: 9999px !important;
            background: var(--md-surfaceContainerHighest) !important;
        }
        ${c("slider")} ${c("barFill")} {
            background: var(--md-primary) !important;
            border-radius: 9999px !important;
            ${cfg.wavySliders ? `
                -webkit-mask-image: ${waveMask} !important;
                mask-image: ${waveMask} !important;
                -webkit-mask-repeat: repeat-x !important;
                mask-repeat: repeat-x !important;
                -webkit-mask-position: 0 center !important;
                mask-position: 0 center !important;
                ${cfg.animateWaves ? "animation: my-discord-wave 1.8s linear infinite !important;" : ""}
            ` : ""}
        }
        ${cfg.wavySliders && cfg.animateWaves ? `
        @keyframes my-discord-wave {
            from { -webkit-mask-position-x: 0px; mask-position-x: 0px; }
            to { -webkit-mask-position-x: 24px; mask-position-x: 24px; }
        }
        ` : ""}
        ${c("slider")} ${c("grabber")} {
            width: 8px !important;
            height: 26px !important;
            margin-top: -13px !important;
            border-radius: 9999px !important;
            background: var(--md-primary) !important;
            border: 2px solid var(--md-surface) !important;
            box-shadow: 0 2px 6px rgba(0,0,0,0.35) !important;
        }
        `;
    }

    if (cfg.m3Icons) {
        css += `
        /* Material 3 Expressive icon state layers & tonal pills */
        ${c("toolbar")} ${c("iconWrapper")},
        ${c("panels")} button[aria-label],
        ${c("channelTextArea")} ${c("button")}${c("buttonWrapper")},
        .vc-btn-iconOnly {
            border-radius: 9999px !important;
            transition: background-color 0.16s ${spring}, transform 0.16s ${spring}, color 0.16s ease !important;
        }
        ${c("toolbar")} ${c("iconWrapper")}:hover,
        ${c("panels")} button[aria-label]:hover,
        ${c("channelTextArea")} ${c("button")}${c("buttonWrapper")}:hover,
        .vc-btn-iconOnly:hover {
            background: color-mix(in srgb, var(--md-primary) 16%, transparent) !important;
            color: var(--md-primary) !important;
        }
        ${c("toolbar")} ${c("iconWrapper")}:active,
        ${c("panels")} button[aria-label]:active,
        ${c("channelTextArea")} ${c("button")}${c("buttonWrapper")}:active {
            transform: scale(0.9);
            border-radius: 10px !important;
        }
        ${c("toolbar")} ${c("selected")} ${c("icon")},
        ${c("modeSelected")} ${c("icon")} {
            color: var(--md-primary) !important;
        }
        `;
    }

    if (cfg.floatingPanels) {
        css += `
        /* Material 3 Floating Panels layout */
        ${c("guilds")} {
            margin: 8px 0 8px 8px !important;
            border-radius: ${r(24)} !important;
            overflow: hidden;
        }
        ${c("sidebar")} {
            margin: 8px !important;
            border-radius: ${r(24)} !important;
            overflow: hidden;
        }
        ${c("chat")} {
            margin: 8px 8px 8px 0 !important;
            border-radius: ${r(24)} !important;
            overflow: hidden;
        }
        ${c("membersWrap")} {
            margin-left: 8px !important;
            border-radius: ${r(20)} !important;
            overflow: hidden;
        }
        `;
    }

    if (cfg.avatarShape === "squircle") {
        css += `
        ${c("avatar")}:not(${c("guildIcon")}),
        ${c("wrapper")}[role="img"] svg foreignObject {
            border-radius: 30% !important;
            mask: none !important;
            -webkit-mask: none !important;
        }
        `;
    } else if (cfg.avatarShape === "rounded") {
        css += `
        ${c("avatar")}:not(${c("guildIcon")}),
        ${c("wrapper")}[role="img"] svg foreignObject {
            border-radius: ${r(10)} !important;
            mask: none !important;
            -webkit-mask: none !important;
        }
        `;
    }

    if (cfg.serverShape === "squircle") {
        css += `
        ${c("guilds")} ${c("wrapper")} svg foreignObject,
        ${c("guildIcon")} {
            border-radius: 32% !important;
            mask: none !important;
            -webkit-mask: none !important;
        }
        `;
    } else if (cfg.serverShape === "rounded") {
        css += `
        ${c("guilds")} ${c("wrapper")} svg foreignObject,
        ${c("guildIcon")} {
            border-radius: ${r(12)} !important;
            mask: none !important;
            -webkit-mask: none !important;
        }
        `;
    }

    if (cfg.androidInputs) {
        css += `
        input${c("input")}, ${c("inputWrapper")} input, textarea${c("input")} {
            border-radius: ${r(14)} !important;
            border: ${cfg.borderWidth}px solid color-mix(in srgb, var(--md-outlineVariant) 70%, transparent) !important;
            transition: border-color 0.15s ease, box-shadow 0.15s ease !important;
        }
        input${c("input")}:focus, ${c("inputWrapper")} input:focus, textarea${c("input")}:focus {
            border-color: var(--md-primary) !important;
            box-shadow: 0 0 0 2px color-mix(in srgb, var(--md-primary) 28%, transparent) !important;
        }
        `;
    }

    if (cfg.androidNavigation) {
        css += `
        ${c("containerDefault")} ${c("link")},
        ${c("interactive")}${c("interactive")},
        ${c("side")} ${c("item")} {
            border-radius: ${r(24)} !important;
            transition: background-color 0.16s ${spring}, border-radius 0.18s ${spring} !important;
        }
        ${c("modeSelected")} ${c("link")},
        ${c("interactiveSelected")},
        ${c("side")} ${c("selected")} {
            background: var(--md-secondaryContainer) !important;
        }
        ${c("modeSelected")} ${c("name")}, ${c("modeSelected")} ${c("icon")},
        ${c("interactiveSelected")} ${c("name")},
        ${c("side")} ${c("selected")} {
            color: var(--md-onSecondaryContainer) !important;
        }
        `;
    }

    if (cfg.chatBarStyle === "pill") {
        css += `
        ${c("channelTextArea")} ${c("scrollableContainer")} {
            border-radius: ${r(28)} !important;
        }
        `;
    } else if (cfg.chatBarStyle === "docked") {
        css += `
        ${c("channelTextArea")} ${c("scrollableContainer")} {
            border-radius: ${r(14)} !important;
        }
        `;
    } else if (cfg.chatBarStyle === "glass") {
        css += `
        ${c("channelTextArea")} ${c("scrollableContainer")} {
            border-radius: ${r(28)} !important;
            border: ${Math.max(1, cfg.borderWidth)}px solid color-mix(in srgb, var(--md-primary) 35%, var(--md-outlineVariant)) !important;
            box-shadow: 0 8px 28px color-mix(in srgb, var(--md-primary) 14%, transparent) !important;
        }
        `;
    }

    if (cfg.messageBubbles) {
        const bubbleFill = cfg.messageBubbleStyle === "outlined"
            ? `background: transparent; border: ${Math.max(1, cfg.borderWidth)}px solid color-mix(in srgb, var(--md-outlineVariant) 65%, transparent);`
            : cfg.messageBubbleStyle === "glass"
                ? `background: color-mix(in srgb, var(--md-surfaceContainerHigh) 55%, transparent); border: 1px solid color-mix(in srgb, var(--md-outlineVariant) 40%, transparent);`
                : `background: color-mix(in srgb, var(--md-surfaceContainer) 60%, transparent);`;

        css += `
        ${c("message")}${c("groupStart")}:not(${c("ephemeral")}) {
            ${bubbleFill}
            border-radius: ${r(18)} !important;
            margin: 4px 12px !important;
            padding-top: 8px !important;
            padding-bottom: 8px !important;
        }
        `;
    }

    if (cfg.density === "compact") {
        css += `
        ${c("cozy")}${c("wrapper")} { padding-top: 2px !important; padding-bottom: 2px !important; }
        ${c("containerDefault")} ${c("link")} { padding-top: 4px !important; padding-bottom: 4px !important; }
        `;
    } else if (cfg.density === "comfortable") {
        css += `
        ${c("cozy")}${c("wrapper")} { padding-top: 6px !important; padding-bottom: 6px !important; }
        ${c("containerDefault")} ${c("link")} { padding-top: 8px !important; padding-bottom: 8px !important; }
        `;
    }

    if (cfg.scrollbarStyle === "android") {
        css += `
        ::-webkit-scrollbar { width: 6px !important; height: 6px !important; }
        ::-webkit-scrollbar-track { background: transparent !important; }
        ::-webkit-scrollbar-thumb {
            background: color-mix(in srgb, var(--md-outline) 55%, transparent) !important;
            border-radius: 9999px !important;
        }
        ::-webkit-scrollbar-thumb:hover { background: var(--md-primary) !important; }
        `;
    } else if (cfg.scrollbarStyle === "hidden") {
        css += `
        ::-webkit-scrollbar { width: 0px !important; height: 0px !important; }
        `;
    }

    return css;
}

export function buildCss({ config: cfg, importedFont, wallpaperUrl }: BuildOptions): string {
    const r = (px: number) => `${Math.round(px * cfg.roundness / 100)}px`;
    const fontPreset = FONT_PRESETS.find(f => f.id === cfg.fontPreset)?.stack ?? FONT_PRESETS[0].stack;
    const font = importedFont ? `"${importedFont}", ${fontPreset}` : fontPreset;

    const darkPalette = buildPaletteFromConfig(cfg, true);
    const lightPalette = buildPaletteFromConfig(cfg, false);

    return `
html.theme-dark, html .theme-dark { ${variables(darkPalette, cfg)} }
html.theme-light, html .theme-light { ${variables(lightPalette, cfg)} }

:root {
    --radius-xs: ${r(8)} !important;
    --radius-sm: ${r(12)} !important;
    --radius-md: ${r(16)} !important;
    --radius-lg: ${r(22)} !important;
    --radius-xl: ${r(28)} !important;
    --font-primary: ${font} !important;
    --font-display: var(--font-primary) !important;
    --font-headline: var(--font-primary) !important;
}

${cfg.fontScale !== 100 ? `html { font-size: ${cfg.fontScale}% !important; }` : ""}

${buildBackgroundCss(cfg, wallpaperUrl)}

${c("searchBar")}, ${c("searchBarComponent")} { border-radius: ${r(24)} !important; }
${c("menu")}[role="menu"] { border-radius: ${r(18)} !important; padding: 6px !important; }
${c("menu")} ${c("item")} { border-radius: ${r(12)} !important; }
[role="dialog"],
[data-mana-component="modal"],
${c("root")}[role="dialog"],
${c("modal")} > ${c("container")},
${c("userPopoutOuter")},
${c("user-profile-popout")},
${c("user-profile-modal")},
${c("quickswitcher")} {
    border-radius: ${r(28)} !important;
}
[data-mana-component="layer-modal"],
${c("standardSidebarView")} {
    border-radius: ${r(24)} !important;
}
${c("tooltip")} { border-radius: ${r(12)} !important; }
${c("embedFull")}, ${c("attachment")}, ${c("imageWrapper")}, .vc-addon-card { border-radius: ${r(18)} !important; }
${c("numberBadge")} { background: var(--md-error) !important; color: var(--md-onError) !important; border-radius: 9999px !important; }

${buildControlsCss(cfg, r)}
${buildBlurCss(cfg)}

.vc-settings-modal-content:has(.my-ui) {
    padding-top: 4px;
}

${cfg.customCss || ""}
`;
}
