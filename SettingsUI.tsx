import { showToast, useRef, useState } from "@webpack/common";
import type { ReactNode } from "react";

import logoBase64 from "file://logo.png?base64";

import {
    BackgroundMode,
    ButtonStyle,
    ChatBarStyle,
    FONT_PRESETS,
    IconShape,
    MessageBubbleStyle,
    MixMode,
    MixStyle,
    resolveSeedHex,
    ScrollbarStyle,
    SEED_COLORS,
    SeedColor,
    SpecVersion,
    STYLE_OPTIONS,
    THEME_PRESETS,
    ThemeConfig,
    UiDensity
} from "./palettes";
import { openSpaceGameModal } from "./SpaceGameModal";
import { buildPaletteFromConfig } from "./theme";

const LOGO_URL = `data:image/png;base64,${logoBase64}`;

type TabId = "colors" | "blur" | "shape" | "background" | "fonts" | "presets";

interface SettingsUIProps {
    cfg: ThemeConfig;
    update: <K extends keyof ThemeConfig>(key: K, value: ThemeConfig[K]) => void;
    updateMany: (patch: Partial<ThemeConfig>) => void;
    resetAll: () => void;
    fontName: string | null;
    wallpaperActive: boolean;
    extractedSeeds: string[];
    onImportFont: (file: File) => Promise<void>;
    onRemoveFont: () => Promise<void>;
    onImportWallpaper: (file: File) => Promise<void>;
    onRemoveWallpaper: () => Promise<void>;
    onExtractColorsFromImage: (file: File) => Promise<void>;
}

function buildWavePath(amplitude: number, totalWidth = 672, period = 28): string {
    const mid = 11;
    const a = Math.max(1.5, Math.min(7, amplitude));
    const half = period / 2;
    let d = `M 0 ${mid}`;
    for (let x = 0; x < totalWidth; x += period) {
        d += ` Q ${x + half * 0.5} ${mid - a} ${x + half} ${mid}`;
        d += ` Q ${x + half * 1.5} ${mid + a} ${x + period} ${mid}`;
    }
    return d;
}

function CheckIcon({ size = 14 }: { size?: number; }) {
    return (
        <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="20 6 9 17 4 12" />
        </svg>
    );
}

function AndroidSwitch({ checked, onChange }: { checked: boolean; onChange: (next: boolean) => void; }) {
    return (
        <button
            type="button"
            role="switch"
            aria-checked={checked}
            className={`my-switch ${checked ? "checked" : ""}`}
            onClick={() => onChange(!checked)}
        >
            <span className="my-switch-thumb">
                {checked ? <CheckIcon size={13} /> : (
                    <svg viewBox="0 0 24 24" width={10} height={10} fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round">
                        <line x1="18" y1="6" x2="6" y2="18" />
                        <line x1="6" y1="6" x2="18" y2="18" />
                    </svg>
                )}
            </span>
        </button>
    );
}

function AndroidSwitchRow({ icon, title, desc, checked, onChange }: {
    icon: ReactNode;
    title: string;
    desc?: string;
    checked: boolean;
    onChange: (next: boolean) => void;
}) {
    return (
        <div className="my-tile my-tile-clickable" onClick={() => onChange(!checked)}>
            <div className="my-tile-row">
                <div className="my-tile-info">
                    <div className="my-tile-icon">{icon}</div>
                    <div className="my-tile-text">
                        <div className="my-tile-title">{title}</div>
                        {desc && <div className="my-tile-desc">{desc}</div>}
                    </div>
                </div>
                <div onClick={e => e.stopPropagation()}>
                    <AndroidSwitch checked={checked} onChange={onChange} />
                </div>
            </div>
        </div>
    );
}

function AndroidSliderRow({ icon, title, desc, value, min, max, step = 1, unit = "", wavy = true, animateWave = true, waveAmplitude = 4, onChange }: {
    icon: ReactNode;
    title: string;
    desc?: string;
    value: number;
    min: number;
    max: number;
    step?: number;
    unit?: string;
    wavy?: boolean;
    animateWave?: boolean;
    waveAmplitude?: number;
    onChange: (next: number) => void;
}) {
    const pct = Math.max(0, Math.min(100, ((value - min) / (max - min)) * 100));
    const displayVal = Number.isInteger(step) ? `${value}${unit}` : `${value.toFixed(1)}${unit}`;

    return (
        <div className="my-tile">
            <div className="my-tile-row">
                <div className="my-tile-info">
                    <div className="my-tile-icon">{icon}</div>
                    <div className="my-tile-text">
                        <div className="my-tile-title">{title}</div>
                        {desc && <div className="my-tile-desc">{desc}</div>}
                    </div>
                </div>
                <span className="my-value-pill">{displayVal}</span>
            </div>
            <div className="my-slider-wrap">
                <div className="my-slider-track-box">
                    <div className={`my-slider-track ${wavy ? "wavy-bg" : ""}`}>
                        {wavy ? (
                            <>
                                <div className="my-slider-inactive-line" style={{ width: `${Math.max(0, 100 - pct)}%` }} />
                                <div className="my-slider-wave-clip" style={{ width: `${pct}%` }}>
                                    <svg
                                        className={`my-slider-wave-svg ${animateWave ? "animate" : ""}`}
                                        width="672"
                                        height="22"
                                        viewBox="0 0 672 22"
                                    >
                                        <path
                                            d={buildWavePath(waveAmplitude)}
                                            fill="none"
                                            stroke="currentColor"
                                            strokeWidth="4.5"
                                            strokeLinecap="round"
                                        />
                                    </svg>
                                </div>
                            </>
                        ) : (
                            <div className="my-slider-fill" style={{ width: `${pct}%` }} />
                        )}
                        <div className="my-slider-stop" />
                    </div>
                    <div className="my-slider-thumb" style={{ left: `${pct}%` }} />
                    <input
                        className="my-slider-input"
                        type="range"
                        min={min}
                        max={max}
                        step={step}
                        value={value}
                        onChange={e => onChange(parseFloat(e.currentTarget.value))}
                    />
                </div>
            </div>
        </div>
    );
}

function AndroidSegmentedRow<T extends string>({ icon, title, desc, value, options, onChange }: {
    icon: ReactNode;
    title: string;
    desc?: string;
    value: T;
    options: { value: T; label: string; }[];
    onChange: (next: T) => void;
}) {
    return (
        <div className="my-tile">
            <div className="my-tile-row">
                <div className="my-tile-info">
                    <div className="my-tile-icon">{icon}</div>
                    <div className="my-tile-text">
                        <div className="my-tile-title">{title}</div>
                        {desc && <div className="my-tile-desc">{desc}</div>}
                    </div>
                </div>
            </div>
            <div className="my-segmented">
                {options.map(opt => {
                    const active = opt.value === value;
                    return (
                        <button
                            key={opt.value}
                            type="button"
                            className={`my-seg-btn ${active ? "active" : ""}`}
                            onClick={() => onChange(opt.value)}
                        >
                            {active && <CheckIcon size={12} />}
                            {opt.label}
                        </button>
                    );
                })}
            </div>
        </div>
    );
}

function ColorPickerRow({ label, hex, onChange }: { label: string; hex: string; onChange: (hex: string) => void; }) {
    return (
        <div className="my-color-row">
            <input
                type="color"
                className="my-color-picker"
                value={/^#[0-9a-f]{6}$/i.test(hex) ? hex : "#7b4fc9"}
                onChange={e => onChange(e.currentTarget.value)}
            />
            <input
                type="text"
                className="my-input"
                value={hex}
                placeholder="#rrggbb"
                aria-label={label}
                onChange={e => onChange(e.currentTarget.value)}
            />
            <div className="my-filter-chips">
                {SEED_COLORS.slice(0, 6).map(s => (
                    <button
                        key={s.id}
                        type="button"
                        title={s.name}
                        className="my-preset-dot"
                        style={{ background: s.hex, cursor: "pointer", padding: 0 }}
                        onClick={() => onChange(s.hex)}
                    />
                ))}
            </div>
        </div>
    );
}

function ColorOverrideTile({ title, desc, enabled, color, onToggle, onColor }: {
    title: string;
    desc: string;
    enabled: boolean;
    color: string;
    onToggle: (v: boolean) => void;
    onColor: (hex: string) => void;
}) {
    return (
        <div className="my-tile">
            <div className="my-tile-row">
                <div className="my-tile-info">
                    <div className="my-tile-icon" style={{ background: color, color: "#fff" }}>
                        <PaletteIcon />
                    </div>
                    <div className="my-tile-text">
                        <div className="my-tile-title">{title}</div>
                        <div className="my-tile-desc">{desc}</div>
                    </div>
                </div>
                <AndroidSwitch checked={enabled} onChange={onToggle} />
            </div>
            {enabled && <ColorPickerRow label={title} hex={color} onChange={onColor} />}
        </div>
    );
}

/* Material 3 Expressive Rounded Icons */
function PaletteIcon() {
    return (
        <svg viewBox="0 0 24 24" width={19} height={19} fill="currentColor">
            <path d="M12 2.5C6.75 2.5 2.5 6.53 2.5 11.5c0 4.97 4.03 9 9 9 .97 0 1.75-.78 1.75-1.75 0-.45-.17-.86-.45-1.17-.28-.32-.44-.71-.44-1.14 0-.97.78-1.75 1.75-1.75h2.06c3 0 5.33-2.32 5.33-5.22C21.5 5.83 17.25 2.5 12 2.5Zm-5.5 9a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3Zm3-4a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3Zm5 0a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3Zm3 4a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3Z" />
        </svg>
    );
}

function MixIcon() {
    return (
        <svg viewBox="0 0 24 24" width={19} height={19} fill="currentColor">
            <path d="M12 3a6 6 0 0 0-3.47 10.9A6 6 0 1 0 17.5 11.5a5.98 5.98 0 0 0-2.03-4.5A6 6 0 0 0 12 3Zm0 2a4 4 0 0 1 3.46 6 6.02 6.02 0 0 0-6.92 0A4 4 0 0 1 12 5Z" />
        </svg>
    );
}

function BlurDropIcon() {
    return (
        <svg viewBox="0 0 24 24" width={19} height={19} fill="currentColor">
            <path d="M12 2.6c-.45 0-.88.18-1.2.5L5.9 8A8.2 8.2 0 1 0 18.1 8l-4.9-4.9c-.32-.32-.75-.5-1.2-.5Zm0 3.2 4.35 4.35A6.15 6.15 0 0 1 18.15 14H5.85a6.15 6.15 0 0 1 1.8-3.85L12 5.8Z" />
        </svg>
    );
}

function WaveIcon() {
    return (
        <svg viewBox="0 0 24 24" width={19} height={19} fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round">
            <path d="M2 12c2.2-4 4.3-4 6.5 0s4.3 4 6.5 0 4.3-4 7 0" />
        </svg>
    );
}

function ShapeIcon() {
    return (
        <svg viewBox="0 0 24 24" width={19} height={19} fill="currentColor">
            <path d="M12 2.5a1.5 1.5 0 0 1 1.3.75l4.4 7.6A1.5 1.5 0 0 1 16.4 13H7.6a1.5 1.5 0 0 1-1.3-2.25l4.4-7.6A1.5 1.5 0 0 1 12 2.5ZM17.5 14a4.25 4.25 0 1 0 0 8.5 4.25 4.25 0 0 0 0-8.5ZM4.5 14.5h6a1.5 1.5 0 0 1 1.5 1.5v5a1.5 1.5 0 0 1-1.5 1.5h-6A1.5 1.5 0 0 1 3 21v-5a1.5 1.5 0 0 1 1.5-1.5Z" />
        </svg>
    );
}

function WallpaperIcon() {
    return (
        <svg viewBox="0 0 24 24" width={19} height={19} fill="currentColor">
            <path d="M5 3h5a1 1 0 1 1 0 2H5v5a1 1 0 1 1-2 0V5a2 2 0 0 1 2-2Zm9 0h5a2 2 0 0 1 2 2v5a1 1 0 1 1-2 0V5h-5a1 1 0 1 1 0-2ZM3 14a1 1 0 0 1 2 0v5h5a1 1 0 1 1 0 2H5a2 2 0 0 1-2-2v-5Zm16 5v-5a1 1 0 1 1 2 0v5a2 2 0 0 1-2 2h-5a1 1 0 1 1 0-2h5Zm-8.7-5.7 2.4 3.2 1.8-2.4a.8.8 0 0 1 1.28 0L18.5 18H5.5l3.52-4.7a.8.8 0 0 1 1.28 0ZM16.5 10a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3Z" />
        </svg>
    );
}

function FontIcon() {
    return (
        <svg viewBox="0 0 24 24" width={19} height={19} fill="currentColor">
            <path d="M9.93 13.5h4.14L12 7.98 9.93 13.5ZM19 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V5a2 2 0 0 0-2-2Zm-3.15 15.5-1.14-3H9.29l-1.14 3H6.06l5-13h1.88l5 13h-2.09Z" />
        </svg>
    );
}

function SparkleIcon() {
    return (
        <svg viewBox="0 0 24 24" width={19} height={19} fill="currentColor">
            <path d="m12 2 2.35 6.9a1 1 0 0 0 .62.62L22 12l-7.03 2.48a1 1 0 0 0-.62.62L12 22l-2.35-6.9a1 1 0 0 0-.62-.62L2 12l7.03-2.48a1 1 0 0 0 .62-.62L12 2Z" />
        </svg>
    );
}

const COLOR_GROUPS: ("All" | SeedColor["group"])[] = ["All", "Cool", "Vibrant", "Warm", "Pastel", "Neutral"];

export function SettingsUI(props: SettingsUIProps) {
    const {
        cfg,
        update,
        updateMany,
        resetAll,
        fontName,
        wallpaperActive,
        extractedSeeds,
        onImportFont,
        onRemoveFont,
        onImportWallpaper,
        onRemoveWallpaper,
        onExtractColorsFromImage
    } = props;

    const [tab, setTab] = useState<TabId>("colors");
    const [colorGroup, setColorGroup] = useState<"All" | SeedColor["group"]>("All");
    const [cssDraft, setCssDraft] = useState(cfg.customCss);
    const [importDraft, setImportDraft] = useState("");

    const fontInputRef = useRef<HTMLInputElement>(null);
    const wallpaperInputRef = useRef<HTMLInputElement>(null);
    const extractInputRef = useRef<HTMLInputElement>(null);
    const lastLogoClickRef = useRef(0);

    const isDark = !document.documentElement.classList.contains("theme-light");
    const p = buildPaletteFromConfig(cfg, isDark);
    const currentSeed = resolveSeedHex(cfg.color, cfg.customColor);

    const visibleSwatches = colorGroup === "All"
        ? SEED_COLORS
        : SEED_COLORS.filter(c => c.group === colorGroup);

    const sliderWaveProps = {
        wavy: cfg.wavySliders,
        animateWave: cfg.animateWaves,
        waveAmplitude: cfg.waveAmplitude
    };

    const handleLogoClick = () => {
        const now = Date.now();
        if (now - lastLogoClickRef.current <= 450) {
            lastLogoClickRef.current = 0;
            openSpaceGameModal(p);
        } else {
            lastLogoClickRef.current = now;
        }
    };

    const randomizeSeed = () => {
        const pick = SEED_COLORS[Math.floor(Math.random() * SEED_COLORS.length)];
        const pick2 = SEED_COLORS[Math.floor(Math.random() * SEED_COLORS.length)];
        const pick3 = SEED_COLORS[Math.floor(Math.random() * SEED_COLORS.length)];
        updateMany({ color: pick.id, mixColor2: pick2.hex, mixColor3: pick3.hex });
        showToast({ text: `Seed: ${pick.name}`, variant: "success" });
    };

    const copyConfigJson = async () => {
        try {
            await navigator.clipboard.writeText(JSON.stringify(cfg, null, 2));
            showToast({ text: "Copied MaterialYou config JSON", variant: "success" });
        } catch {
            showToast({ text: "Could not copy to clipboard", variant: "critical" });
        }
    };

    const applyImportJson = () => {
        try {
            const parsed = JSON.parse(importDraft);
            if (!parsed || typeof parsed !== "object") throw new Error("Invalid JSON");
            updateMany(parsed);
            setCssDraft(parsed.customCss ?? cfg.customCss);
            setImportDraft("");
            showToast({ text: "Imported MaterialYou preset!", variant: "success" });
        } catch (err) {
            showToast({ text: `Invalid JSON: ${(err as Error).message}`, variant: "critical" });
        }
    };

    const mixGradient = cfg.mixMode === "three"
        ? `linear-gradient(90deg, ${currentSeed}, ${cfg.mixColor2}, ${cfg.mixColor3})`
        : cfg.mixMode === "two"
            ? `linear-gradient(90deg, ${currentSeed}, ${cfg.mixColor2})`
            : currentSeed;

    return (
        <div className="my-ui">
            <input
                ref={fontInputRef}
                type="file"
                accept=".ttf,.otf,.woff2"
                style={{ display: "none" }}
                onChange={async e => {
                    const file = e.currentTarget.files?.[0];
                    e.currentTarget.value = "";
                    if (!file) return;
                    try {
                        await onImportFont(file);
                        showToast({ text: `Loaded font ${file.name}`, variant: "success" });
                    } catch (err) {
                        showToast({ text: `Font error: ${(err as Error).message}`, variant: "critical" });
                    }
                }}
            />
            <input
                ref={wallpaperInputRef}
                type="file"
                accept="image/*"
                style={{ display: "none" }}
                onChange={async e => {
                    const file = e.currentTarget.files?.[0];
                    e.currentTarget.value = "";
                    if (!file) return;
                    try {
                        await onImportWallpaper(file);
                        showToast({ text: "Wallpaper applied & colors extracted", variant: "success" });
                    } catch (err) {
                        showToast({ text: `Wallpaper error: ${(err as Error).message}`, variant: "critical" });
                    }
                }}
            />
            <input
                ref={extractInputRef}
                type="file"
                accept="image/*"
                style={{ display: "none" }}
                onChange={async e => {
                    const file = e.currentTarget.files?.[0];
                    e.currentTarget.value = "";
                    if (!file) return;
                    try {
                        await onExtractColorsFromImage(file);
                        showToast({ text: "Extracted palette from image!", variant: "success" });
                    } catch (err) {
                        showToast({ text: `Could not extract: ${(err as Error).message}`, variant: "critical" });
                    }
                }}
            />

            {/* Hero Card with logo.png at top + Android 17 Space Easter Egg on double click */}
            <div className="my-hero">
                <div className="my-hero-top">
                    <div className="my-hero-brand">
                        <button
                            type="button"
                            className="my-logo-btn"
                            title="MaterialYou"
                            onClick={handleLogoClick}
                        >
                            <img src={LOGO_URL} alt="MaterialYou Logo" className="my-logo-img" />
                        </button>
                        <div className="my-hero-title">
                            <h4>Material You Studio</h4>
                            <span>
                                {STYLE_OPTIONS.find(s => s.value === cfg.style)?.label} · {cfg.mixMode === "single" ? "1-Color" : cfg.mixMode === "two" ? "2-Color Mix" : "3-Color Mix"} · {cfg.blur ? `Blur ${cfg.blurStrength}px` : "Blur Off"}
                            </span>
                        </div>
                    </div>

                    <div className="my-hero-actions">
                        <button type="button" className="my-btn sm filled" onClick={randomizeSeed}>
                            Randomize
                        </button>
                        <button
                            type="button"
                            className={`my-btn sm ${cfg.blur ? "tonal" : "outlined"}`}
                            onClick={() => update("blur", !cfg.blur)}
                        >
                            {cfg.blur ? "Blur: ON" : "Blur: OFF"}
                        </button>
                        <button
                            type="button"
                            className={`my-btn sm ${cfg.wavySliders ? "tonal" : "outlined"}`}
                            onClick={() => update("wavySliders", !cfg.wavySliders)}
                        >
                            {cfg.wavySliders ? "Wavy: ON" : "Wavy: OFF"}
                        </button>
                        <button
                            type="button"
                            className={`my-btn sm ${cfg.amoled ? "tonal" : "outlined"}`}
                            onClick={() => update("amoled", !cfg.amoled)}
                        >
                            {cfg.amoled ? "AMOLED: ON" : "AMOLED: OFF"}
                        </button>
                    </div>
                </div>

                <div className="my-mini-preview">
                    <div className="my-mini-sidebar">
                        <div className="my-mini-nav active"># general</div>
                        <div className="my-mini-nav"># media</div>
                        <div className="my-mini-nav"># themes</div>
                    </div>
                    <div className="my-mini-chat">
                        <div className="my-mini-msg">
                            <div className="my-mini-avatar">M3</div>
                            <div className="my-mini-lines">
                                <div className="my-mini-line accent" />
                                <div className="my-mini-line" style={{ width: "86%" }} />
                            </div>
                        </div>
                        <div className="my-mini-bar">
                            <div className="my-mini-chips">
                                <span className="my-mini-pill primary">Send</span>
                                <span className="my-mini-pill tonal">Monet</span>
                            </div>
                            <AndroidSwitch checked={cfg.blur} onChange={v => update("blur", v)} />
                        </div>
                    </div>
                </div>

                <div className="my-palette-strip">
                    {[
                        { label: "PRI", bg: p.primary, fg: p.onPrimary },
                        { label: "P-C", bg: p.primaryContainer, fg: p.onPrimaryContainer },
                        { label: "S-C", bg: p.secondaryContainer, fg: p.onSecondaryContainer },
                        { label: "TER", bg: p.tertiary, fg: p.onTertiary },
                        { label: "T-C", bg: p.tertiaryContainer, fg: p.onTertiaryContainer },
                        { label: "SUR", bg: p.surfaceContainerHigh, fg: p.onSurface },
                        { label: "ERR", bg: p.error, fg: p.onError }
                    ].map(chip => (
                        <div
                            key={chip.label}
                            title={`${chip.label}: ${chip.bg}`}
                            className="my-palette-chip"
                            style={{ background: chip.bg, color: chip.fg }}
                        >
                            {chip.label}
                        </div>
                    ))}
                </div>
            </div>

            {/* Android M3 Expressive Navigation Tabs */}
            <div className="my-tabs">
                {([
                    { id: "colors", label: "Colors", icon: <PaletteIcon /> },
                    { id: "blur", label: "Blur & Glass", icon: <BlurDropIcon /> },
                    { id: "shape", label: "Shape & UI", icon: <ShapeIcon /> },
                    { id: "background", label: "Background", icon: <WallpaperIcon /> },
                    { id: "fonts", label: "Fonts & CSS", icon: <FontIcon /> },
                    { id: "presets", label: "Presets", icon: <SparkleIcon /> }
                ] as { id: TabId; label: string; icon: ReactNode; }[]).map(t => (
                    <button
                        key={t.id}
                        type="button"
                        className={`my-tab ${tab === t.id ? "active" : ""}`}
                        onClick={() => setTab(t.id)}
                    >
                        {t.icon}
                        {t.label}
                    </button>
                ))}
            </div>

            {/* TAB: COLORS */}
            {tab === "colors" && (
                <>
                    <div className="my-section">
                        <div className="my-section-label">
                            <span>2-Color & 3-Color Mixing</span>
                        </div>
                        <div className="my-group">
                            <AndroidSegmentedRow<MixMode>
                                icon={<MixIcon />}
                                title="Color Mix Mode"
                                desc="Blend 2 or 3 distinct colors across Primary, Secondary & Tertiary palettes"
                                value={cfg.mixMode}
                                options={[
                                    { value: "single", label: "Single Seed" },
                                    { value: "two", label: "2-Color Mix" },
                                    { value: "three", label: "3-Color Mix" }
                                ]}
                                onChange={v => update("mixMode", v)}
                            />

                            {cfg.mixMode !== "single" && (
                                <>
                                    <div className="my-tile">
                                        <div className="my-tile-title">Live Mix Gradient</div>
                                        <div className="my-mix-bar" style={{ background: mixGradient }} />
                                    </div>

                                    <AndroidSegmentedRow<MixStyle>
                                        icon={<MixIcon />}
                                        title="Mixing Algorithm"
                                        desc="Harmony shifts accents, Blend merges seeds, Split assigns separate palettes"
                                        value={cfg.mixStyle}
                                        options={[
                                            { value: "harmony", label: "Harmony" },
                                            { value: "blend", label: "Perceptual Blend" },
                                            { value: "split", label: "Split Roles" }
                                        ]}
                                        onChange={v => update("mixStyle", v)}
                                    />

                                    <div className="my-tile">
                                        <div className="my-tile-title">Second Mix Color</div>
                                        <ColorPickerRow
                                            label="Second mix color"
                                            hex={cfg.mixColor2}
                                            onChange={hex => update("mixColor2", hex)}
                                        />
                                    </div>

                                    <AndroidSliderRow
                                        icon={<MixIcon />}
                                        title="Second Color Influence"
                                        value={cfg.mixRatio2}
                                        min={0}
                                        max={100}
                                        step={1}
                                        unit="%"
                                        {...sliderWaveProps}
                                        onChange={v => update("mixRatio2", v)}
                                    />

                                    {cfg.mixMode === "three" && (
                                        <>
                                            <div className="my-tile">
                                                <div className="my-tile-title">Third Mix Color</div>
                                                <ColorPickerRow
                                                    label="Third mix color"
                                                    hex={cfg.mixColor3}
                                                    onChange={hex => update("mixColor3", hex)}
                                                />
                                            </div>
                                            <AndroidSliderRow
                                                icon={<MixIcon />}
                                                title="Third Color Influence"
                                                value={cfg.mixRatio3}
                                                min={0}
                                                max={100}
                                                step={1}
                                                unit="%"
                                                {...sliderWaveProps}
                                                onChange={v => update("mixRatio3", v)}
                                            />
                                        </>
                                    )}
                                </>
                            )}
                        </div>
                    </div>

                    <div className="my-section">
                        <div className="my-section-label">
                            <span>Primary Seed Palette ({SEED_COLORS.length} swatches + custom)</span>
                            <button
                                type="button"
                                className="my-btn sm tonal"
                                onClick={() => extractInputRef.current?.click()}
                            >
                                Pick from Image
                            </button>
                        </div>
                        <div className="my-group">
                            <div className="my-tile">
                                <div className="my-filter-chips">
                                    {COLOR_GROUPS.map(g => (
                                        <button
                                            key={g}
                                            type="button"
                                            className={`my-chip ${colorGroup === g ? "active" : ""}`}
                                            onClick={() => setColorGroup(g)}
                                        >
                                            {g}
                                        </button>
                                    ))}
                                </div>
                                <div className="my-swatch-grid">
                                    {visibleSwatches.map(swatch => {
                                        const active = cfg.color === swatch.id;
                                        return (
                                            <button
                                                key={swatch.id}
                                                type="button"
                                                title={`${swatch.name} (${swatch.hex})`}
                                                className={`my-swatch ${active ? "active" : ""}`}
                                                style={{ background: swatch.hex }}
                                                onClick={() => update("color", swatch.id)}
                                            >
                                                {active && (
                                                    <span className="my-swatch-check">
                                                        <CheckIcon size={12} />
                                                    </span>
                                                )}
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>

                            {extractedSeeds.length > 0 && (
                                <div className="my-tile">
                                    <div className="my-tile-title">Extracted from Image</div>
                                    <div className="my-swatch-grid">
                                        {extractedSeeds.map((hex, i) => {
                                            const active = cfg.color === "custom" && cfg.customColor.toLowerCase() === hex.toLowerCase();
                                            return (
                                                <button
                                                    key={`${hex}-${i}`}
                                                    type="button"
                                                    title={hex}
                                                    className={`my-swatch ${active ? "active" : ""}`}
                                                    style={{ background: hex }}
                                                    onClick={() => updateMany({ color: "custom", customColor: hex })}
                                                >
                                                    {active && (
                                                        <span className="my-swatch-check">
                                                            <CheckIcon size={12} />
                                                        </span>
                                                    )}
                                                </button>
                                            );
                                        })}
                                    </div>
                                </div>
                            )}

                            <div className="my-tile">
                                <div className="my-tile-row">
                                    <div className="my-tile-text">
                                        <div className="my-tile-title">Custom Seed Color</div>
                                        <div className="my-tile-desc">Pick any hex color for Monet palette generation</div>
                                    </div>
                                    {cfg.color === "custom" && <span className="my-status-pill">Active</span>}
                                </div>
                                <div className="my-color-row">
                                    <input
                                        type="color"
                                        className="my-color-picker"
                                        value={currentSeed}
                                        onChange={e => updateMany({ color: "custom", customColor: e.currentTarget.value })}
                                    />
                                    <input
                                        type="text"
                                        className="my-input"
                                        value={cfg.customColor}
                                        placeholder="#ff8800"
                                        onChange={e => updateMany({ color: "custom", customColor: e.currentTarget.value })}
                                    />
                                    <button
                                        type="button"
                                        className="my-btn sm tonal"
                                        onClick={() => update("color", "custom")}
                                    >
                                        Use Custom
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>

                    <div className="my-section">
                        <div className="my-section-label"><span>Monet Algorithm & Surface Tone</span></div>
                        <div className="my-group">
                            <div className="my-tile">
                                <div className="my-style-grid">
                                    {STYLE_OPTIONS.map(s => (
                                        <button
                                            key={s.value}
                                            type="button"
                                            className={`my-style-card ${cfg.style === s.value ? "active" : ""}`}
                                            onClick={() => update("style", s.value)}
                                        >
                                            <strong>{s.label}</strong>
                                            <span>{s.desc}</span>
                                        </button>
                                    ))}
                                </div>
                            </div>

                            <AndroidSegmentedRow<SpecVersion>
                                icon={<SparkleIcon />}
                                title="Material 3 Color Spec"
                                desc="2025 Expressive brings richer Android 16/17 vibrancy & contrast"
                                value={cfg.specVersion}
                                options={[
                                    { value: "2025", label: "M3 2025 Expressive" },
                                    { value: "2021", label: "M3 2021 Classic" }
                                ]}
                                onChange={v => update("specVersion", v)}
                            />

                            <AndroidSliderRow
                                icon={<PaletteIcon />}
                                title="Contrast Level"
                                desc="Adjusts foreground/background separation (-1.0 soft to +1.0 high)"
                                value={cfg.contrast}
                                min={-1}
                                max={1}
                                step={0.1}
                                {...sliderWaveProps}
                                onChange={v => update("contrast", v)}
                            />

                            <AndroidSliderRow
                                icon={<MixIcon />}
                                title="Surface Color Tint"
                                desc="Controls how much seed color saturates dark/light surfaces"
                                value={cfg.surfaceTint}
                                min={0}
                                max={160}
                                step={5}
                                unit="%"
                                {...sliderWaveProps}
                                onChange={v => update("surfaceTint", v)}
                            />

                            <AndroidSwitchRow
                                icon={<SparkleIcon />}
                                title="AMOLED Pure Black"
                                desc="Deep pitch-black OLED surfaces while preserving vivid Monet accents"
                                checked={cfg.amoled}
                                onChange={v => update("amoled", v)}
                            />
                        </div>
                    </div>

                    <div className="my-section">
                        <div className="my-section-label"><span>Independent Accent Overrides</span></div>
                        <div className="my-group">
                            <ColorOverrideTile
                                title="Primary Accent Override"
                                desc="Override buttons, links, switches and brand highlights"
                                enabled={cfg.useCustomPrimary}
                                color={cfg.primaryOverride}
                                onToggle={v => update("useCustomPrimary", v)}
                                onColor={hex => update("primaryOverride", hex)}
                            />
                            <ColorOverrideTile
                                title="Secondary Container Override"
                                desc="Override active channel/settings pills and tonal buttons"
                                enabled={cfg.useCustomSecondary}
                                color={cfg.secondaryOverride}
                                onToggle={v => update("useCustomSecondary", v)}
                                onColor={hex => update("secondaryOverride", hex)}
                            />
                            <ColorOverrideTile
                                title="Tertiary Accent Override"
                                desc="Override tertiary highlights and ambient glow"
                                enabled={cfg.useCustomTertiary}
                                color={cfg.tertiaryOverride}
                                onToggle={v => update("useCustomTertiary", v)}
                                onColor={hex => update("tertiaryOverride", hex)}
                            />
                        </div>
                    </div>
                </>
            )}

            {/* TAB: BLUR & GLASS */}
            {tab === "blur" && (
                <>
                    <div className="my-section">
                        <div className="my-section-label"><span>Frosted Glass Engine</span></div>
                        <div className="my-group">
                            <AndroidSwitchRow
                                icon={<BlurDropIcon />}
                                title="Frosted Glass Blur"
                                desc="Applies real-time backdrop blur across modals, windows, popouts & panels"
                                checked={cfg.blur}
                                onChange={v => update("blur", v)}
                            />
                            <AndroidSliderRow
                                icon={<BlurDropIcon />}
                                title="Blur Strength"
                                desc="Gaussian backdrop blur radius"
                                value={cfg.blurStrength}
                                min={0}
                                max={60}
                                step={1}
                                unit=" px"
                                {...sliderWaveProps}
                                onChange={v => update("blurStrength", v)}
                            />
                            <AndroidSliderRow
                                icon={<PaletteIcon />}
                                title="Glass Saturation"
                                desc="Boosts color vibrancy shining through frosted glass"
                                value={cfg.blurSaturation}
                                min={100}
                                max={240}
                                step={5}
                                unit="%"
                                {...sliderWaveProps}
                                onChange={v => update("blurSaturation", v)}
                            />
                            <AndroidSliderRow
                                icon={<SparkleIcon />}
                                title="Glass Brightness"
                                desc="Adjusts luminance of blurred content behind panels"
                                value={cfg.blurBrightness}
                                min={60}
                                max={130}
                                step={2}
                                unit="%"
                                {...sliderWaveProps}
                                onChange={v => update("blurBrightness", v)}
                            />
                        </div>
                    </div>

                    <div className="my-section">
                        <div className="my-section-label"><span>Opacity & Modal Scrim</span></div>
                        <div className="my-group">
                            <AndroidSliderRow
                                icon={<BlurDropIcon />}
                                title="Modal & Window Opacity"
                                desc="Lower opacity lets more blurred background show through dialogs & popouts"
                                value={cfg.glassOpacity}
                                min={15}
                                max={95}
                                step={1}
                                unit="%"
                                {...sliderWaveProps}
                                onChange={v => update("glassOpacity", v)}
                            />
                            <AndroidSliderRow
                                icon={<BlurDropIcon />}
                                title="Sidebar & Panel Opacity"
                                desc="Translucency for server rail, channels, chat & member list"
                                value={cfg.panelOpacity}
                                min={15}
                                max={95}
                                step={1}
                                unit="%"
                                {...sliderWaveProps}
                                onChange={v => update("panelOpacity", v)}
                            />
                            <AndroidSliderRow
                                icon={<BlurDropIcon />}
                                title="Modal Backdrop Dim (Scrim)"
                                desc="Controls how dark the area around open modals gets (lower = clearer blur)"
                                value={cfg.scrimOpacity}
                                min={0}
                                max={85}
                                step={1}
                                unit="%"
                                {...sliderWaveProps}
                                onChange={v => update("scrimOpacity", v)}
                            />
                            <AndroidSliderRow
                                icon={<BlurDropIcon />}
                                title="Modal Backdrop Blur"
                                desc="Optional extra blur on the dimmed area outside modals"
                                value={cfg.scrimBlur}
                                min={0}
                                max={24}
                                step={1}
                                unit=" px"
                                {...sliderWaveProps}
                                onChange={v => update("scrimBlur", v)}
                            />
                        </div>
                    </div>

                    <div className="my-section">
                        <div className="my-section-label"><span>Glass Targets & Polish</span></div>
                        <div className="my-group">
                            <AndroidSwitchRow
                                icon={<BlurDropIcon />}
                                title="Blur Modals & Settings Windows"
                                desc="Plugin modals, profile modals, quick switcher & Discord Settings"
                                checked={cfg.blurModals}
                                onChange={v => update("blurModals", v)}
                            />
                            <AndroidSwitchRow
                                icon={<BlurDropIcon />}
                                title="Blur Popouts, Menus & Tooltips"
                                desc="Context menus, user popouts, emoji/GIF drawer, search & autocomplete"
                                checked={cfg.blurPopouts}
                                onChange={v => update("blurPopouts", v)}
                            />
                            <AndroidSwitchRow
                                icon={<BlurDropIcon />}
                                title="Blur Main Sidebars & Chat"
                                desc="Translucent guilds rail, channel sidebar, chat area & member list"
                                checked={cfg.blurPanels}
                                onChange={v => update("blurPanels", v)}
                            />
                            <AndroidSwitchRow
                                icon={<BlurDropIcon />}
                                title="Blur Cards & Chat Composer"
                                desc="Frosted message input box and plugin/addon cards"
                                checked={cfg.blurCards}
                                onChange={v => update("blurCards", v)}
                            />
                            <AndroidSwitchRow
                                icon={<ShapeIcon />}
                                title="Glass Rim Borders"
                                desc="Subtle translucent Material outline around frosted windows"
                                checked={cfg.glassBorder}
                                onChange={v => update("glassBorder", v)}
                            />
                            <AndroidSwitchRow
                                icon={<SparkleIcon />}
                                title="Glass Top Specular Sheen"
                                desc="Soft inner top light edge and elevation shadow"
                                checked={cfg.glassHighlight}
                                onChange={v => update("glassHighlight", v)}
                            />
                            <AndroidSwitchRow
                                icon={<WallpaperIcon />}
                                title="Transparent Desktop Window Mode"
                                desc="Makes app root transparent (requires Vencord Transparent Window enabled)"
                                checked={cfg.transparentWindow}
                                onChange={v => update("transparentWindow", v)}
                            />
                        </div>
                    </div>
                </>
            )}

            {/* TAB: SHAPE & UI */}
            {tab === "shape" && (
                <>
                    <div className="my-section">
                        <div className="my-section-label"><span>Wavy Expressive Sliders</span></div>
                        <div className="my-group">
                            <AndroidSwitchRow
                                icon={<WaveIcon />}
                                title="Wavy Draggable Sliders"
                                desc="Material 3 Expressive wavy lines for every slider & Discord seekbar"
                                checked={cfg.wavySliders}
                                onChange={v => update("wavySliders", v)}
                            />
                            {cfg.wavySliders && (
                                <>
                                    <AndroidSwitchRow
                                        icon={<WaveIcon />}
                                        title="Animate Wave Flow"
                                        desc="Smoothly animates the wavy slider track"
                                        checked={cfg.animateWaves}
                                        onChange={v => update("animateWaves", v)}
                                    />
                                    <AndroidSliderRow
                                        icon={<WaveIcon />}
                                        title="Wave Height"
                                        desc="Controls wave amplitude on draggable sliders"
                                        value={cfg.waveAmplitude}
                                        min={2}
                                        max={7}
                                        step={0.5}
                                        unit=" px"
                                        {...sliderWaveProps}
                                        onChange={v => update("waveAmplitude", v)}
                                    />
                                </>
                            )}
                        </div>
                    </div>

                    <div className="my-section">
                        <div className="my-section-label"><span>Android Material 3 Controls & Icons</span></div>
                        <div className="my-group">
                            <AndroidSliderRow
                                icon={<ShapeIcon />}
                                title="Corner Roundness"
                                desc="Global roundness multiplier for windows, cards, inputs & pills"
                                value={cfg.roundness}
                                min={0}
                                max={180}
                                step={5}
                                unit="%"
                                {...sliderWaveProps}
                                onChange={v => update("roundness", v)}
                            />
                            <AndroidSegmentedRow<ButtonStyle>
                                icon={<ShapeIcon />}
                                title="Android Button Style"
                                desc="Style Discord & Vencord buttons with Android M3 Expressive physics"
                                value={cfg.buttonStyle}
                                options={[
                                    { value: "androidExpressive", label: "M3 Expressive" },
                                    { value: "pill", label: "Full Pill" },
                                    { value: "tonal", label: "Tonal" },
                                    { value: "outlined", label: "Outlined" },
                                    { value: "discord", label: "Default" }
                                ]}
                                onChange={v => update("buttonStyle", v)}
                            />
                            <AndroidSwitchRow
                                icon={<SparkleIcon />}
                                title="Material 3 Expressive Icons"
                                desc="Adds M3 pill state halos, primary active tint & spring press to icons"
                                checked={cfg.m3Icons}
                                onChange={v => update("m3Icons", v)}
                            />
                            <AndroidSwitchRow
                                icon={<ShapeIcon />}
                                title="Android M3 Pill Switches"
                                desc="Thick Android 15/16/17 pill switches with springy thumb scaling"
                                checked={cfg.androidSwitches}
                                onChange={v => update("androidSwitches", v)}
                            />
                            <AndroidSwitchRow
                                icon={<WaveIcon />}
                                title="Android M3 Discord Sliders"
                                desc="Applies Material 3 thick/wavy tracks to Discord volume & settings sliders"
                                checked={cfg.androidSliders}
                                onChange={v => update("androidSliders", v)}
                            />
                            <AndroidSwitchRow
                                icon={<ShapeIcon />}
                                title="Material Outlined Inputs"
                                desc="Rounded input fields with primary focus halo"
                                checked={cfg.androidInputs}
                                onChange={v => update("androidInputs", v)}
                            />
                            <AndroidSwitchRow
                                icon={<ShapeIcon />}
                                title="Android Navigation Pills"
                                desc="Tonal secondaryContainer active pills in channels, DMs & settings"
                                checked={cfg.androidNavigation}
                                onChange={v => update("androidNavigation", v)}
                            />
                            <AndroidSwitchRow
                                icon={<SparkleIcon />}
                                title="Expressive Spring Animations"
                                desc="Smooth M3 motion curves and active button corner morphing"
                                checked={cfg.animations}
                                onChange={v => update("animations", v)}
                            />
                        </div>
                    </div>

                    <div className="my-section">
                        <div className="my-section-label"><span>Layout, Avatars & Chat</span></div>
                        <div className="my-group">
                            <AndroidSwitchRow
                                icon={<ShapeIcon />}
                                title="Floating Material Panels"
                                desc="Separates server rail, channel sidebar & chat into floating rounded cards"
                                checked={cfg.floatingPanels}
                                onChange={v => update("floatingPanels", v)}
                            />
                            <AndroidSegmentedRow<IconShape>
                                icon={<ShapeIcon />}
                                title="User Avatar Shape"
                                value={cfg.avatarShape}
                                options={[
                                    { value: "circle", label: "Circle" },
                                    { value: "squircle", label: "M3 Squircle" },
                                    { value: "rounded", label: "Rounded" }
                                ]}
                                onChange={v => update("avatarShape", v)}
                            />
                            <AndroidSegmentedRow<IconShape>
                                icon={<ShapeIcon />}
                                title="Server Icon Shape"
                                value={cfg.serverShape}
                                options={[
                                    { value: "squircle", label: "M3 Squircle" },
                                    { value: "circle", label: "Circle" },
                                    { value: "rounded", label: "Rounded" }
                                ]}
                                onChange={v => update("serverShape", v)}
                            />
                            <AndroidSegmentedRow<UiDensity>
                                icon={<ShapeIcon />}
                                title="UI Density"
                                value={cfg.density}
                                options={[
                                    { value: "compact", label: "Compact" },
                                    { value: "default", label: "Default" },
                                    { value: "comfortable", label: "Comfortable" }
                                ]}
                                onChange={v => update("density", v)}
                            />
                            <AndroidSliderRow
                                icon={<ShapeIcon />}
                                title="Glass & Input Border Width"
                                value={cfg.borderWidth}
                                min={0}
                                max={3}
                                step={1}
                                unit=" px"
                                {...sliderWaveProps}
                                onChange={v => update("borderWidth", v)}
                            />
                            <AndroidSegmentedRow<ChatBarStyle>
                                icon={<ShapeIcon />}
                                title="Chat Composer Shape"
                                value={cfg.chatBarStyle}
                                options={[
                                    { value: "pill", label: "Pill" },
                                    { value: "glass", label: "Accent Rim" },
                                    { value: "docked", label: "Docked" }
                                ]}
                                onChange={v => update("chatBarStyle", v)}
                            />
                            <AndroidSwitchRow
                                icon={<ShapeIcon />}
                                title="Material Message Cards"
                                desc="Groups chat messages inside rounded Material surfaces"
                                checked={cfg.messageBubbles}
                                onChange={v => update("messageBubbles", v)}
                            />
                            {cfg.messageBubbles && (
                                <AndroidSegmentedRow<MessageBubbleStyle>
                                    icon={<ShapeIcon />}
                                    title="Message Card Style"
                                    value={cfg.messageBubbleStyle}
                                    options={[
                                        { value: "tonal", label: "Tonal" },
                                        { value: "glass", label: "Glass" },
                                        { value: "outlined", label: "Outlined" }
                                    ]}
                                    onChange={v => update("messageBubbleStyle", v)}
                                />
                            )}
                            <AndroidSegmentedRow<ScrollbarStyle>
                                icon={<ShapeIcon />}
                                title="Scrollbar Style"
                                value={cfg.scrollbarStyle}
                                options={[
                                    { value: "android", label: "Android Thin" },
                                    { value: "hidden", label: "Hidden" },
                                    { value: "default", label: "Default" }
                                ]}
                                onChange={v => update("scrollbarStyle", v)}
                            />
                        </div>
                    </div>
                </>
            )}

            {/* TAB: BACKGROUND */}
            {tab === "background" && (
                <>
                    <div className="my-section">
                        <div className="my-section-label"><span>Backdrop Canvas</span></div>
                        <div className="my-group">
                            <AndroidSegmentedRow<BackgroundMode>
                                icon={<WallpaperIcon />}
                                title="Background Style"
                                desc="Renders behind translucent panels & frosted windows"
                                value={cfg.bgMode}
                                options={[
                                    { value: "aurora", label: "Aurora Mesh" },
                                    { value: "ambient", label: "Ambient Orbs" },
                                    { value: "gradient", label: "Gradient" },
                                    { value: "wallpaper", label: "Wallpaper" },
                                    { value: "solid", label: "Solid" }
                                ]}
                                onChange={v => update("bgMode", v)}
                            />

                            {(cfg.bgMode === "aurora" || cfg.bgMode === "ambient") && (
                                <>
                                    <AndroidSliderRow
                                        icon={<SparkleIcon />}
                                        title="Glow Intensity"
                                        desc="Strength of Monet radial color orbs behind glass"
                                        value={cfg.ambientIntensity}
                                        min={0}
                                        max={100}
                                        step={1}
                                        unit="%"
                                        {...sliderWaveProps}
                                        onChange={v => update("ambientIntensity", v)}
                                    />
                                    <AndroidSwitchRow
                                        icon={<SparkleIcon />}
                                        title="Animate Ambient Glow"
                                        desc="Subtle slow breathing hue shift behind blurred surfaces"
                                        checked={cfg.animateAmbient}
                                        onChange={v => update("animateAmbient", v)}
                                    />
                                </>
                            )}

                            {cfg.bgMode === "gradient" && (
                                <div className="my-tile">
                                    <div className="my-tile-title">Custom Gradient Colors</div>
                                    <div className="my-color-row">
                                        <input
                                            type="color"
                                            className="my-color-picker"
                                            value={cfg.gradientColor1}
                                            onChange={e => update("gradientColor1", e.currentTarget.value)}
                                        />
                                        <input
                                            type="text"
                                            className="my-input"
                                            value={cfg.gradientColor1}
                                            onChange={e => update("gradientColor1", e.currentTarget.value)}
                                        />
                                        <input
                                            type="color"
                                            className="my-color-picker"
                                            value={cfg.gradientColor2}
                                            onChange={e => update("gradientColor2", e.currentTarget.value)}
                                        />
                                        <input
                                            type="text"
                                            className="my-input"
                                            value={cfg.gradientColor2}
                                            onChange={e => update("gradientColor2", e.currentTarget.value)}
                                        />
                                    </div>
                                </div>
                            )}

                            {cfg.bgMode === "gradient" && (
                                <AndroidSliderRow
                                    icon={<WallpaperIcon />}
                                    title="Gradient Angle"
                                    value={cfg.gradientAngle}
                                    min={0}
                                    max={360}
                                    step={5}
                                    unit="°"
                                    {...sliderWaveProps}
                                    onChange={v => update("gradientAngle", v)}
                                />
                            )}
                        </div>
                    </div>

                    <div className="my-section">
                        <div className="my-section-label"><span>Custom Wallpaper</span></div>
                        <div className="my-group">
                            <div className="my-tile">
                                <div className="my-file-row">
                                    <div className="my-tile-info">
                                        <div className="my-tile-icon"><WallpaperIcon /></div>
                                        <div className="my-tile-text">
                                            <div className="my-tile-title">Wallpaper Image</div>
                                            <div className="my-tile-desc">Auto-extracts Material You seed colors when uploaded</div>
                                        </div>
                                    </div>
                                    <span className="my-status-pill">
                                        {wallpaperActive ? "Wallpaper Loaded" : "No Image"}
                                    </span>
                                </div>
                                <div className="my-hero-actions">
                                    <button
                                        type="button"
                                        className="my-btn filled"
                                        onClick={() => wallpaperInputRef.current?.click()}
                                    >
                                        Choose Wallpaper
                                    </button>
                                    {wallpaperActive && (
                                        <button
                                            type="button"
                                            className="my-btn danger"
                                            onClick={() => onRemoveWallpaper().then(() => showToast({ text: "Wallpaper removed", variant: "success" }))}
                                        >
                                            Remove Wallpaper
                                        </button>
                                    )}
                                </div>
                            </div>

                            {wallpaperActive && (
                                <>
                                    <AndroidSliderRow
                                        icon={<BlurDropIcon />}
                                        title="Wallpaper Blur"
                                        value={cfg.wallpaperBlur}
                                        min={0}
                                        max={32}
                                        step={1}
                                        unit=" px"
                                        {...sliderWaveProps}
                                        onChange={v => update("wallpaperBlur", v)}
                                    />
                                    <AndroidSliderRow
                                        icon={<WallpaperIcon />}
                                        title="Wallpaper Dim"
                                        value={cfg.wallpaperDim}
                                        min={0}
                                        max={85}
                                        step={1}
                                        unit="%"
                                        {...sliderWaveProps}
                                        onChange={v => update("wallpaperDim", v)}
                                    />
                                    <AndroidSliderRow
                                        icon={<WallpaperIcon />}
                                        title="Wallpaper Opacity"
                                        value={cfg.wallpaperOpacity}
                                        min={20}
                                        max={100}
                                        step={1}
                                        unit="%"
                                        {...sliderWaveProps}
                                        onChange={v => update("wallpaperOpacity", v)}
                                    />
                                </>
                            )}
                        </div>
                    </div>
                </>
            )}

            {/* TAB: FONTS & CSS */}
            {tab === "fonts" && (
                <>
                    <div className="my-section">
                        <div className="my-section-label"><span>Typography & Scale</span></div>
                        <div className="my-group">
                            <div className="my-tile">
                                <div className="my-tile-title">Font Preset</div>
                                <div className="my-style-grid">
                                    {FONT_PRESETS.map(f => (
                                        <button
                                            key={f.id}
                                            type="button"
                                            className={`my-style-card ${cfg.fontPreset === f.id ? "active" : ""}`}
                                            onClick={() => update("fontPreset", f.id)}
                                        >
                                            <strong>{f.label}</strong>
                                            <span style={{ fontFamily: f.stack }}>Aa Bb Cc 123</span>
                                        </button>
                                    ))}
                                </div>
                            </div>

                            <div className="my-tile">
                                <div className="my-file-row">
                                    <div className="my-tile-info">
                                        <div className="my-tile-icon"><FontIcon /></div>
                                        <div className="my-tile-text">
                                            <div className="my-tile-title">Import Custom Font</div>
                                            <div className="my-tile-desc">Supports .ttf, .otf and .woff2 stored locally</div>
                                        </div>
                                    </div>
                                    <span className="my-status-pill">
                                        {fontName ? `Active: ${fontName}` : "Using Preset"}
                                    </span>
                                </div>
                                <div className="my-hero-actions">
                                    <button
                                        type="button"
                                        className="my-btn filled"
                                        onClick={() => fontInputRef.current?.click()}
                                    >
                                        Import Font File
                                    </button>
                                    {fontName && (
                                        <button
                                            type="button"
                                            className="my-btn danger"
                                            onClick={() => onRemoveFont().then(() => showToast({ text: "Removed custom font", variant: "success" }))}
                                        >
                                            Remove Font
                                        </button>
                                    )}
                                </div>
                            </div>

                            <AndroidSliderRow
                                icon={<FontIcon />}
                                title="Global Font Scale"
                                desc="Scales Discord interface text size"
                                value={cfg.fontScale}
                                min={85}
                                max={120}
                                step={1}
                                unit="%"
                                {...sliderWaveProps}
                                onChange={v => update("fontScale", v)}
                            />
                        </div>
                    </div>

                    <div className="my-section">
                        <div className="my-section-label"><span>Custom CSS Injection</span></div>
                        <div className="my-group">
                            <div className="my-tile">
                                <div className="my-tile-desc">
                                    You can reference any Material You token like <code>var(--md-primary)</code> or <code>var(--md-surfaceContainerHigh)</code>.
                                </div>
                                <textarea
                                    className="my-textarea"
                                    value={cssDraft}
                                    placeholder="/* Optional custom CSS overrides */"
                                    onChange={e => setCssDraft(e.currentTarget.value)}
                                />
                                <div className="my-hero-actions">
                                    <button
                                        type="button"
                                        className="my-btn filled"
                                        onClick={() => {
                                            update("customCss", cssDraft);
                                            showToast({ text: "Custom CSS applied", variant: "success" });
                                        }}
                                    >
                                        Apply CSS
                                    </button>
                                    <button
                                        type="button"
                                        className="my-btn outlined"
                                        onClick={() => {
                                            setCssDraft("");
                                            update("customCss", "");
                                        }}
                                    >
                                        Clear
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>
                </>
            )}

            {/* TAB: PRESETS */}
            {tab === "presets" && (
                <>
                    <div className="my-section">
                        <div className="my-section-label"><span>One-Click Material You Presets</span></div>
                        <div className="my-preset-grid">
                            {THEME_PRESETS.map(preset => (
                                <button
                                    key={preset.id}
                                    type="button"
                                    className="my-preset-card"
                                    onClick={() => {
                                        updateMany(preset.patch);
                                        showToast({ text: `Applied "${preset.name}"`, variant: "success" });
                                    }}
                                >
                                    <div className="my-preset-dots">
                                        {preset.preview.map((dot, idx) => (
                                            <span key={idx} className="my-preset-dot" style={{ background: dot }} />
                                        ))}
                                    </div>
                                    <div className="my-preset-name">{preset.name}</div>
                                    <div className="my-preset-sub">{preset.subtitle}</div>
                                </button>
                            ))}
                        </div>
                    </div>

                    <div className="my-section">
                        <div className="my-section-label"><span>Backup, Share & Reset</span></div>
                        <div className="my-group">
                            <div className="my-tile">
                                <div className="my-tile-title">Export / Import Settings JSON</div>
                                <div className="my-hero-actions">
                                    <button type="button" className="my-btn tonal" onClick={copyConfigJson}>
                                        Copy Config JSON
                                    </button>
                                    <button
                                        type="button"
                                        className="my-btn danger"
                                        onClick={() => {
                                            resetAll();
                                            setCssDraft("");
                                            showToast({ text: "Reset all MaterialYou settings", variant: "success" });
                                        }}
                                    >
                                        Reset Everything
                                    </button>
                                </div>
                                <textarea
                                    className="my-textarea"
                                    value={importDraft}
                                    placeholder="Paste exported MaterialYou JSON here to restore..."
                                    onChange={e => setImportDraft(e.currentTarget.value)}
                                />
                                <div className="my-hero-actions">
                                    <button type="button" className="my-btn filled" onClick={applyImportJson}>
                                        Import Config JSON
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>
                </>
            )}

            {/* Contributors Footer at the very bottom */}
            <div className="my-section">
                <div className="my-section-label"><span>Contributors</span></div>
                <div className="my-contrib-grid">
                    <div className="my-contrib-card">
                        <div className="my-contrib-left">
                            <div className="my-contrib-avatar">I</div>
                            <div>
                                <div className="my-contrib-name">imqiyton</div>
                                <div className="my-contrib-role">Creator & Developer</div>
                            </div>
                        </div>
                        <span className="my-status-pill">Owner</span>
                    </div>
                    <div className="my-contrib-card">
                        <div className="my-contrib-left">
                            <div className="my-contrib-avatar" style={{ background: "var(--md-tertiaryContainer)", color: "var(--md-onTertiaryContainer)" }}>Z</div>
                            <div>
                                <div className="my-contrib-name">z3nyc</div>
                                <div className="my-contrib-role">Logo & Visual Design</div>
                            </div>
                        </div>
                        <span className="my-status-pill">Designer</span>
                    </div>
                </div>
            </div>
        </div>
    );
}
