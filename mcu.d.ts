export declare function argbFromHex(hex: string): number;
export declare function hexFromArgb(argb: number): string;

export declare const Hct: {
    fromInt(argb: number): { hue: number; chroma: number; tone: number; toInt(): number; };
    from(hue: number, chroma: number, tone: number): { hue: number; chroma: number; tone: number; toInt(): number; };
};

export declare const Variant: {
    MONOCHROME: number;
    NEUTRAL: number;
    TONAL_SPOT: number;
    VIBRANT: number;
    EXPRESSIVE: number;
    FIDELITY: number;
    CONTENT: number;
    RAINBOW: number;
    FRUIT_SALAD: number;
};

export declare const DynamicScheme: new (opts: {
    sourceColorHct: unknown;
    variant: number;
    contrastLevel: number;
    isDark: boolean;
    platform?: "phone" | "watch";
    specVersion?: "2021" | "2025";
}) => Record<string, number>;

export declare const Score: {
    score(colorsToPopulation: Map<number, number>, options?: { desired?: number; fallbackColorARGB?: number; filter?: boolean; }): number[];
};

export declare const TonalPalette: {
    fromInt(argb: number): { tone(tone: number): number; };
    fromHueAndChroma(hue: number, chroma: number): { tone(tone: number): number; };
};

type Scheme = new (source: unknown, isDark: boolean, contrast: number, specVersion?: "2021" | "2025", platform?: "phone" | "watch") => Record<string, number>;
export declare const SchemeMonochrome: Scheme, SchemeRainbow: Scheme, SchemeVibrant: Scheme, SchemeTonalSpot: Scheme, SchemeExpressive: Scheme;
