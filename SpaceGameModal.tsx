import { Modal, openModal, useEffect, useRef, useState } from "@webpack/common";
import { RenderModalProps } from "@vencord/discord-types";

import logoBase64 from "file://logo.png?base64";

import { Palette } from "./theme";

const LOGO_URL = `data:image/png;base64,${logoBase64}`;

interface Planet {
    id: string;
    name: string;
    x: number;
    y: number;
    radius: number;
    color: string;
    ringColor?: string;
    landed: boolean;
}

interface Orb {
    x: number;
    y: number;
    r: number;
    taken: boolean;
}

interface Particle {
    x: number;
    y: number;
    vx: number;
    vy: number;
    life: number;
    maxLife: number;
    color: string;
    size: number;
}

interface HudState {
    x: number;
    y: number;
    vel: number;
    thrust: number;
    nearestName: string;
    nearestDist: number;
    landedOn: string | null;
    discovered: number;
    score: number;
}

const PLANET_NAMES = [
    "ANDROID-17",
    "MONET-PRIME",
    "PIXELIA",
    "EXPRESSIA",
    "AETHER-9",
    "LUNA-M3",
    "ORBIT-X",
    "SOLARIS-17",
    "CHROMATICA",
    "NEBULA-V"
];

function seededRand(seed: number) {
    let s = seed % 2147483647;
    if (s <= 0) s += 2147483646;
    return () => (s = (s * 16807) % 2147483647) / 2147483647;
}

function generateSector(seed: number, palette: Palette) {
    const rand = seededRand(seed);
    const colors = [palette.primary, palette.tertiary, palette.secondaryContainer, "#38bdf8", "#f472b6", "#34d399"];
    const planets: Planet[] = [];
    const orbs: Orb[] = [];

    for (let i = 0; i < 16; i++) {
        const angle = rand() * Math.PI * 2;
        const dist = 320 + rand() * 2400;
        const radius = 38 + rand() * 56;
        planets.push({
            id: `p-${i}`,
            name: PLANET_NAMES[i % PLANET_NAMES.length] + (i >= PLANET_NAMES.length ? `-${i}` : ""),
            x: Math.cos(angle) * dist,
            y: Math.sin(angle) * dist,
            radius,
            color: colors[i % colors.length],
            ringColor: rand() > 0.45 ? palette.primaryContainer : undefined,
            landed: false
        });
    }

    for (let i = 0; i < 65; i++) {
        const angle = rand() * Math.PI * 2;
        const dist = 160 + rand() * 2500;
        orbs.push({
            x: Math.cos(angle) * dist,
            y: Math.sin(angle) * dist,
            r: 7,
            taken: false
        });
    }

    return { planets, orbs };
}

function SpaceGameModal({ transitionState, onClose, palette }: RenderModalProps & { palette: Palette; }) {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const [autopilot, setAutopilot] = useState(false);
    const autopilotRef = useRef(false);
    const [sectorSeed, setSectorSeed] = useState(17);
    const [hud, setHud] = useState<HudState>({
        x: 0,
        y: 0,
        vel: 0,
        thrust: 0,
        nearestName: "ANDROID-17",
        nearestDist: 320,
        landedOn: null,
        discovered: 0,
        score: 0
    });

    useEffect(() => {
        autopilotRef.current = autopilot;
    }, [autopilot]);

    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext("2d");
        if (!ctx) return;

        const W = 680;
        const H = 400;
        canvas.width = W;
        canvas.height = H;

        const { planets, orbs } = generateSector(sectorSeed, palette);
        const ship = { x: 0, y: 0, vx: 0.4, vy: -0.2, angle: -Math.PI / 2, thrust: 0, landedPlanet: null as Planet | null };
        const particles: Particle[] = [];
        const keys = new Set<string>();
        const pointer = { down: false, x: W / 2, y: H / 2 };
        let score = 0;
        let frame = 0;
        let raf = 0;

        const logoImg = new Image();
        logoImg.src = LOGO_URL;

        const onKeyDown = (e: KeyboardEvent) => {
            if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space", " "].includes(e.key)) {
                e.preventDefault();
            }
            keys.add(e.key.toLowerCase());
        };
        const onKeyUp = (e: KeyboardEvent) => keys.delete(e.key.toLowerCase());

        const toCanvasPos = (clientX: number, clientY: number) => {
            const rect = canvas.getBoundingClientRect();
            return {
                x: ((clientX - rect.left) / rect.width) * W,
                y: ((clientY - rect.top) / rect.height) * H
            };
        };

        const onPointerDown = (e: PointerEvent) => {
            pointer.down = true;
            const pos = toCanvasPos(e.clientX, e.clientY);
            pointer.x = pos.x;
            pointer.y = pos.y;
        };
        const onPointerMove = (e: PointerEvent) => {
            if (!pointer.down) return;
            const pos = toCanvasPos(e.clientX, e.clientY);
            pointer.x = pos.x;
            pointer.y = pos.y;
        };
        const onPointerUp = () => {
            pointer.down = false;
        };

        window.addEventListener("keydown", onKeyDown);
        window.addEventListener("keyup", onKeyUp);
        canvas.addEventListener("pointerdown", onPointerDown);
        window.addEventListener("pointermove", onPointerMove);
        window.addEventListener("pointerup", onPointerUp);

        const loop = () => {
            frame++;

            // Input & steering
            let thrusting = false;
            let boost = false;

            if (keys.has("arrowleft") || keys.has("a")) ship.angle -= 0.065;
            if (keys.has("arrowright") || keys.has("d")) ship.angle += 0.065;
            if (keys.has("arrowup") || keys.has("w") || keys.has(" ")) {
                thrusting = true;
                boost = keys.has(" ");
            }
            if (keys.has("arrowdown") || keys.has("s")) {
                ship.vx *= 0.94;
                ship.vy *= 0.94;
            }

            if (pointer.down) {
                const dx = pointer.x - W / 2;
                const dy = pointer.y - H / 2;
                if (dx * dx + dy * dy > 100) {
                    ship.angle = Math.atan2(dy, dx);
                    thrusting = true;
                    boost = dx * dx + dy * dy > 18000;
                }
            } else if (autopilotRef.current && !thrusting) {
                const target = planets.find(p => !p.landed) ?? planets[0];
                if (target) {
                    const dx = target.x - ship.x;
                    const dy = target.y - ship.y;
                    const dist = Math.hypot(dx, dy);
                    ship.angle = Math.atan2(dy, dx);
                    if (dist > target.radius + 45) {
                        thrusting = Math.hypot(ship.vx, ship.vy) < 4.5;
                    } else {
                        ship.vx *= 0.92;
                        ship.vy *= 0.92;
                    }
                }
            }

            if (thrusting) {
                const power = boost ? 0.22 : 0.12;
                ship.vx += Math.cos(ship.angle) * power;
                ship.vy += Math.sin(ship.angle) * power;
                ship.thrust = Math.min(100, ship.thrust + 12);
                ship.landedPlanet = null;

                for (let i = 0; i < (boost ? 3 : 1); i++) {
                    const spread = (Math.random() - 0.5) * 0.45;
                    const spd = 1.8 + Math.random() * 2.2;
                    particles.push({
                        x: ship.x - Math.cos(ship.angle) * 14,
                        y: ship.y - Math.sin(ship.angle) * 14,
                        vx: ship.vx - Math.cos(ship.angle + spread) * spd,
                        vy: ship.vy - Math.sin(ship.angle + spread) * spd,
                        life: 0,
                        maxLife: 18 + Math.random() * 14,
                        color: boost ? palette.tertiary : palette.primary,
                        size: boost ? 3.5 : 2.5
                    });
                }
            } else {
                ship.thrust = Math.max(0, ship.thrust - 8);
            }

            // Gravity, collisions & landing
            let nearest = planets[0];
            let nearestDist = Infinity;

            for (const pl of planets) {
                const dx = pl.x - ship.x;
                const dy = pl.y - ship.y;
                const dist = Math.hypot(dx, dy);
                if (dist < nearestDist) {
                    nearestDist = dist;
                    nearest = pl;
                }

                // Gentle orbital gravity
                if (dist < pl.radius * 5.2 && dist > pl.radius + 10) {
                    const pull = (pl.radius * 0.22) / (dist * dist * 0.04 + 1);
                    ship.vx += (dx / dist) * pull * 0.18;
                    ship.vy += (dy / dist) * pull * 0.18;
                }

                // Surface touch -> land or bounce
                if (dist <= pl.radius + 12) {
                    const nx = dx / (dist || 1);
                    const ny = dy / (dist || 1);
                    const speed = Math.hypot(ship.vx, ship.vy);
                    ship.x = pl.x - nx * (pl.radius + 12);
                    ship.y = pl.y - ny * (pl.radius + 12);

                    if (speed < 2.8 && !thrusting) {
                        ship.vx = 0;
                        ship.vy = 0;
                        ship.landedPlanet = pl;
                        if (!pl.landed) {
                            pl.landed = true;
                            score += 500;
                        }
                    } else {
                        ship.vx = -nx * Math.max(1.2, speed * 0.45);
                        ship.vy = -ny * Math.max(1.2, speed * 0.45);
                    }
                }
            }

            // Collect orbs
            for (const orb of orbs) {
                if (orb.taken) continue;
                if (Math.hypot(orb.x - ship.x, orb.y - ship.y) < orb.r + 16) {
                    orb.taken = true;
                    score += 100;
                    for (let i = 0; i < 10; i++) {
                        const a = (Math.PI * 2 * i) / 10;
                        particles.push({
                            x: orb.x,
                            y: orb.y,
                            vx: Math.cos(a) * 2.4,
                            vy: Math.sin(a) * 2.4,
                            life: 0,
                            maxLife: 20,
                            color: palette.tertiary,
                            size: 3
                        });
                    }
                }
            }

            // Soft space drag & max speed
            ship.vx *= 0.994;
            ship.vy *= 0.994;
            const speed = Math.hypot(ship.vx, ship.vy);
            if (speed > 8.5) {
                ship.vx = (ship.vx / speed) * 8.5;
                ship.vy = (ship.vy / speed) * 8.5;
            }
            ship.x += ship.vx;
            ship.y += ship.vy;

            // Update particles
            for (let i = particles.length - 1; i >= 0; i--) {
                const pt = particles[i];
                pt.x += pt.vx;
                pt.y += pt.vy;
                pt.life++;
                if (pt.life >= pt.maxLife) particles.splice(i, 1);
            }

            // DRAW
            ctx.fillStyle = "#06050b";
            ctx.fillRect(0, 0, W, H);

            // Subtle Material You nebula glow
            const neb = ctx.createRadialGradient(W * 0.25, H * 0.25, 20, W * 0.5, H * 0.5, W * 0.8);
            neb.addColorStop(0, `${palette.primaryContainer}55`);
            neb.addColorStop(0.55, `${palette.tertiaryContainer}28`);
            neb.addColorStop(1, "transparent");
            ctx.fillStyle = neb;
            ctx.fillRect(0, 0, W, H);

            // Parallax starfield
            const cellSize = 140;
            const startCol = Math.floor((ship.x * 0.4 - W / 2) / cellSize) - 1;
            const endCol = startCol + Math.ceil(W / cellSize) + 3;
            const startRow = Math.floor((ship.y * 0.4 - H / 2) / cellSize) - 1;
            const endRow = startRow + Math.ceil(H / cellSize) + 3;

            for (let c = startCol; c <= endCol; c++) {
                for (let r = startRow; r <= endRow; r++) {
                    const hash = Math.abs(Math.sin(c * 127.1 + r * 311.7) * 43758.5453);
                    const sx = (c + (hash % 1)) * cellSize - ship.x * 0.4 + W / 2;
                    const sy = (r + ((hash * 7.3) % 1)) * cellSize - ship.y * 0.4 + H / 2;
                    const size = 0.8 + ((hash * 13) % 1.8);
                    ctx.fillStyle = (hash % 1) > 0.85 ? palette.primary : "rgba(255,255,255,0.72)";
                    ctx.beginPath();
                    ctx.arc(sx, sy, size, 0, Math.PI * 2);
                    ctx.fill();
                }
            }

            ctx.save();
            ctx.translate(W / 2 - ship.x, H / 2 - ship.y);

            // Draw planets
            for (const pl of planets) {
                const sx = pl.x - ship.x + W / 2;
                const sy = pl.y - ship.y + H / 2;
                if (sx < -200 || sx > W + 200 || sy < -200 || sy > H + 200) continue;

                // Gravity orbit dashed ring
                ctx.save();
                ctx.setLineDash([4, 6]);
                ctx.strokeStyle = pl.landed ? `${palette.primary}66` : "rgba(255,255,255,0.12)";
                ctx.lineWidth = 1.2;
                ctx.beginPath();
                ctx.arc(pl.x, pl.y, pl.radius * 2.2, 0, Math.PI * 2);
                ctx.stroke();
                ctx.restore();

                // Planet glow
                const pg = ctx.createRadialGradient(pl.x - pl.radius * 0.3, pl.y - pl.radius * 0.3, 4, pl.x, pl.y, pl.radius);
                pg.addColorStop(0, "#ffffffcc");
                pg.addColorStop(0.35, pl.color);
                pg.addColorStop(1, "#120e1c");
                ctx.fillStyle = pg;
                ctx.beginPath();
                ctx.arc(pl.x, pl.y, pl.radius, 0, Math.PI * 2);
                ctx.fill();

                if (pl.ringColor) {
                    ctx.save();
                    ctx.translate(pl.x, pl.y);
                    ctx.rotate(-0.35);
                    ctx.strokeStyle = `${pl.ringColor}aa`;
                    ctx.lineWidth = 4;
                    ctx.beginPath();
                    ctx.ellipse(0, 0, pl.radius * 1.55, pl.radius * 0.36, 0, 0, Math.PI * 2);
                    ctx.stroke();
                    ctx.restore();
                }

                // Label + Landed flag
                ctx.fillStyle = pl.landed ? palette.primary : "rgba(255,255,255,0.75)";
                ctx.font = "600 11px Roboto, sans-serif";
                ctx.textAlign = "center";
                ctx.fillText(pl.landed ? `★ ${pl.name}` : pl.name, pl.x, pl.y + pl.radius + 16);
            }

            // Draw energy orbs
            for (const orb of orbs) {
                if (orb.taken) continue;
                const pulse = 1 + Math.sin(frame * 0.1 + orb.x) * 0.2;
                ctx.fillStyle = palette.tertiary;
                ctx.beginPath();
                ctx.arc(orb.x, orb.y, orb.r * pulse, 0, Math.PI * 2);
                ctx.fill();
            }

            // Draw particles
            for (const pt of particles) {
                const alpha = 1 - pt.life / pt.maxLife;
                ctx.globalAlpha = alpha;
                ctx.fillStyle = pt.color;
                ctx.beginPath();
                ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
                ctx.fill();
            }
            ctx.globalAlpha = 1;

            // Draw Android 17 spacecraft
            ctx.save();
            ctx.translate(ship.x, ship.y);
            ctx.rotate(ship.angle);

            ctx.fillStyle = palette.onSurface;
            ctx.strokeStyle = palette.primary;
            ctx.lineWidth = 2.2;
            ctx.beginPath();
            ctx.moveTo(16, 0);
            ctx.lineTo(-11, -10);
            ctx.lineTo(-6, 0);
            ctx.lineTo(-11, 10);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();

            if (logoImg.complete) {
                ctx.save();
                ctx.beginPath();
                ctx.arc(-1, 0, 5.5, 0, Math.PI * 2);
                ctx.clip();
                ctx.drawImage(logoImg, -6.5, -5.5, 11, 11);
                ctx.restore();
            }
            ctx.restore();
            ctx.restore();

            // Direction indicator arrow toward nearest undiscovered planet
            const target = planets.find(p => !p.landed) ?? nearest;
            if (target) {
                const dx = target.x - ship.x;
                const dy = target.y - ship.y;
                const d = Math.hypot(dx, dy);
                if (d > 220) {
                    const a = Math.atan2(dy, dx);
                    const ax = W / 2 + Math.cos(a) * 145;
                    const ay = H / 2 + Math.sin(a) * 145;
                    ctx.save();
                    ctx.translate(ax, ay);
                    ctx.rotate(a);
                    ctx.fillStyle = palette.primary;
                    ctx.beginPath();
                    ctx.moveTo(8, 0);
                    ctx.lineTo(-5, -5);
                    ctx.lineTo(-5, 5);
                    ctx.closePath();
                    ctx.fill();
                    ctx.restore();
                }
            }

            if (frame % 6 === 0) {
                setHud({
                    x: Math.round(ship.x),
                    y: Math.round(ship.y),
                    vel: Number(speed.toFixed(1)),
                    thrust: Math.round(ship.thrust),
                    nearestName: nearest?.name ?? "SPACE",
                    nearestDist: Math.max(0, Math.round(nearestDist - (nearest?.radius ?? 0))),
                    landedOn: ship.landedPlanet?.name ?? null,
                    discovered: planets.filter(p => p.landed).length,
                    score
                });
            }

            raf = requestAnimationFrame(loop);
        };

        raf = requestAnimationFrame(loop);
        return () => {
            cancelAnimationFrame(raf);
            window.removeEventListener("keydown", onKeyDown);
            window.removeEventListener("keyup", onKeyUp);
            canvas.removeEventListener("pointerdown", onPointerDown);
            window.removeEventListener("pointermove", onPointerMove);
            window.removeEventListener("pointerup", onPointerUp);
        };
    }, [sectorSeed, palette]);

    return (
        <Modal
            transitionState={transitionState}
            onClose={onClose}
            size="lg"
            title={
                <div className="my-game-header">
                    <img src={LOGO_URL} alt="Android 17" className="my-game-logo" />
                    <div>
                        <div className="my-game-title">Android 17 Space Explorer</div>
                        <div className="my-game-sub">Easter Egg · Use WASD / Arrows + Space or drag inside space</div>
                    </div>
                </div>
            }
        >
            <div className="my-game-wrap">
                <div className="my-game-hud-row">
                    <span className="my-status-pill">SCORE: {hud.score}</span>
                    <span className="my-status-pill">PLANETS LANDED: {hud.discovered}</span>
                    <span className="my-status-pill">VEL: {hud.vel}</span>
                    <span className="my-status-pill">THRUST: {hud.thrust}%</span>
                </div>

                <canvas ref={canvasRef} className="my-game-canvas" />

                <div className="my-game-hud-row">
                    <span className="my-game-telemetry">
                        {hud.landedOn
                            ? `★ LANDED ON ${hud.landedOn}`
                            : `NEAREST: ${hud.nearestName} (${hud.nearestDist}m) · POS (${hud.x}, ${hud.y})`}
                    </span>
                    <div className="my-hero-actions">
                        <button
                            type="button"
                            className={`my-btn sm ${autopilot ? "filled" : "tonal"}`}
                            onClick={() => setAutopilot(a => !a)}
                        >
                            {autopilot ? "Autopilot: ON" : "Autopilot: OFF"}
                        </button>
                        <button
                            type="button"
                            className="my-btn sm outlined"
                            onClick={() => setSectorSeed(s => s + 17)}
                        >
                            New Sector
                        </button>
                    </div>
                </div>
            </div>
        </Modal>
    );
}

export function openSpaceGameModal(palette: Palette) {
    openModal(props => <SpaceGameModal {...props} palette={palette} />);
}
