document.addEventListener("DOMContentLoaded", () => {
    // ============================================================
    // LOTTIE
    // ============================================================

    const lottieContainer = document.getElementById("lottieContainer");

    if (lottieContainer && typeof lottie !== "undefined") {
        lottie.loadAnimation({
            container: lottieContainer,
            renderer: "svg",
            loop: true,
            autoplay: true,
            path: "agric.json",
        });
    }

    // ============================================================
    // CANVAS
    // ============================================================

    const canvas = document.getElementById("bgCanvas");
    if (!canvas) return;

    const ctx = canvas.getContext("2d", {
        alpha: true,
    });

    let width = 0;
    let height = 0;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    function resize() {
        width = window.innerWidth;
        height = window.innerHeight;

        dpr = Math.min(window.devicePixelRatio || 1, 2);

        canvas.width = width * dpr;
        canvas.height = height * dpr;

        canvas.style.width = width + "px";
        canvas.style.height = height + "px";

        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

        createWorld();
    }

    window.addEventListener("resize", resize);

    // ============================================================
    // CONFIGURATION
    // ============================================================

    const CONFIG = {
        // Day/night speed.
        // Increase this to make the day/night cycle faster.
        dayDuration: 90000,

        // Number of background plants
        plantCount: 18,

        // Falling leaves
        leafCount: 22,

        // Flying pollinators
        insectCount: 7,

        // Background particles
        particleCount: 35,

        // Maximum distance for subtle particle connections
        connectionDistance: 110,
    };

    // ============================================================
    // WORLD ARRAYS
    // ============================================================

    let plants = [];
    let leaves = [];
    let insects = [];
    let particles = [];

    let startTime = performance.now();

    // ============================================================
    // HELPERS
    // ============================================================

    const random = (min, max) =>
        Math.random() * (max - min) + min;

    const clamp = (value, min, max) =>
        Math.max(min, Math.min(max, value));

    const lerp = (a, b, t) =>
        a + (b - a) * t;

    const easeInOut = (t) =>
        t < 0.5
            ? 2 * t * t
            : 1 - Math.pow(-2 * t + 2, 2) / 2;

    // ============================================================
    // DAY / NIGHT
    // ============================================================

    function getDayProgress(time) {
        return (
            ((time - startTime) % CONFIG.dayDuration) /
            CONFIG.dayDuration
        );
    }

    function getSkyState(progress) {
        // 0 = midnight
        // 0.25 = sunrise
        // 0.5 = noon
        // 0.75 = sunset

        const sunAngle = progress * Math.PI * 2;

        const sunX =
            width / 2 +
            Math.cos(sunAngle - Math.PI / 2) *
            width *
            0.46;

        const sunY =
            height * 0.52 -
            Math.sin(sunAngle - Math.PI / 2) *
            height *
            0.42;

        const moonX =
            width / 2 +
            Math.cos(sunAngle - Math.PI / 2 + Math.PI) *
            width *
            0.46;

        const moonY =
            height * 0.52 -
            Math.sin(sunAngle - Math.PI / 2 + Math.PI) *
            height *
            0.42;

        // Sun visibility
        const daylight =
            Math.max(
                0,
                Math.sin(sunAngle)
            );

        return {
            progress,
            daylight,
            sunX,
            sunY,
            moonX,
            moonY,
        };
    }

    // ============================================================
    // BACKGROUND SKY
    // ============================================================

    function drawSky(state) {
        const daylight = state.daylight;

        const topDay = [190, 225, 247];
        const bottomDay = [238, 249, 235];

        const topNight = [15, 28, 42];
        const bottomNight = [37, 55, 65];

        const top = [
            lerp(topNight[0], topDay[0], daylight),
            lerp(topNight[1], topDay[1], daylight),
            lerp(topNight[2], topDay[2], daylight),
        ];

        const bottom = [
            lerp(bottomNight[0], bottomDay[0], daylight),
            lerp(bottomNight[1], bottomDay[1], daylight),
            lerp(bottomNight[2], bottomDay[2], daylight),
        ];

        const gradient = ctx.createLinearGradient(
            0,
            0,
            0,
            height
        );

        gradient.addColorStop(
            0,
            `rgb(${top.join(",")})`
        );

        gradient.addColorStop(
            1,
            `rgb(${bottom.join(",")})`
        );

        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, width, height);
    }

    // ============================================================
    // SUN
    // ============================================================

    function drawSun(state) {
        if (state.daylight <= 0.01) return;

        const alpha = clamp(
            state.daylight * 1.5,
            0,
            1
        );

        ctx.save();

        // Soft sunlight glow
        const glow = ctx.createRadialGradient(
            state.sunX,
            state.sunY,
            5,
            state.sunX,
            state.sunY,
            90
        );

        glow.addColorStop(
            0,
            `rgba(255, 220, 80, ${0.45 * alpha})`
        );

        glow.addColorStop(
            1,
            "rgba(255,220,80,0)"
        );

        ctx.fillStyle = glow;

        ctx.beginPath();
        ctx.arc(
            state.sunX,
            state.sunY,
            90,
            0,
            Math.PI * 2
        );

        ctx.fill();

        // Sun
        ctx.globalAlpha = alpha;
        ctx.fillStyle = "#FFD95A";

        ctx.beginPath();
        ctx.arc(
            state.sunX,
            state.sunY,
            25,
            0,
            Math.PI * 2
        );

        ctx.fill();

        ctx.restore();
    }

    // ============================================================
    // MOON
    // ============================================================

    function drawMoon(state) {
        const night = 1 - state.daylight;

        if (night <= 0.01) return;

        ctx.save();

        ctx.globalAlpha = clamp(night * 1.5, 0, 1);

        // Moon glow
        const glow = ctx.createRadialGradient(
            state.moonX,
            state.moonY,
            5,
            state.moonX,
            state.moonY,
            75
        );

        glow.addColorStop(
            0,
            "rgba(220,235,255,0.25)"
        );

        glow.addColorStop(
            1,
            "rgba(220,235,255,0)"
        );

        ctx.fillStyle = glow;

        ctx.beginPath();
        ctx.arc(
            state.moonX,
            state.moonY,
            75,
            0,
            Math.PI * 2
        );

        ctx.fill();

        // Moon
        ctx.fillStyle = "#F4F7E8";

        ctx.beginPath();
        ctx.arc(
            state.moonX,
            state.moonY,
            21,
            0,
            Math.PI * 2
        );

        ctx.fill();

        // Moon crater
        ctx.fillStyle = "rgba(180,190,185,0.3)";

        ctx.beginPath();
        ctx.arc(
            state.moonX - 7,
            state.moonY - 5,
            4,
            0,
            Math.PI * 2
        );

        ctx.fill();

        ctx.beginPath();
        ctx.arc(
            state.moonX + 7,
            state.moonY + 8,
            3,
            0,
            Math.PI * 2
        );

        ctx.fill();

        ctx.restore();
    }

    // ============================================================
    // STARS
    // ============================================================

    function drawStars(state, time) {
        const night = 1 - state.daylight;

        if (night <= 0.05) return;

        ctx.save();

        const starCount = Math.min(
            70,
            Math.floor(width / 15)
        );

        for (let i = 0; i < starCount; i++) {
            const x =
                (i * 137.37) % width;

            const y =
                (i * 71.17) % (height * 0.55);

            const twinkle =
                0.5 +
                Math.sin(time * 0.002 + i) * 0.5;

            ctx.globalAlpha =
                night * (0.25 + twinkle * 0.4);

            ctx.fillStyle = "#FFFFFF";

            ctx.beginPath();

            ctx.arc(
                x,
                y,
                1 + (i % 2),
                0,
                Math.PI * 2
            );

            ctx.fill();
        }

        ctx.restore();
    }

    // ============================================================
    // GROUND
    // ============================================================

    function drawGround(state) {
        const daylight = state.daylight;

        ctx.save();

        const groundY = height * 0.87;

        const gradient = ctx.createLinearGradient(
            0,
            groundY,
            0,
            height
        );

        gradient.addColorStop(
            0,
            daylight > 0.2
                ? "rgba(64,115,65,0.55)"
                : "rgba(20,45,34,0.75)"
        );

        gradient.addColorStop(
            1,
            daylight > 0.2
                ? "rgba(31,75,42,0.8)"
                : "rgba(12,30,26,0.95)"
        );

        ctx.fillStyle = gradient;

        ctx.beginPath();
        ctx.moveTo(0, groundY);

        ctx.quadraticCurveTo(
            width * 0.25,
            groundY - 20,
            width * 0.5,
            groundY
        );

        ctx.quadraticCurveTo(
            width * 0.75,
            groundY + 20,
            width,
            groundY - 5
        );

        ctx.lineTo(width, height);
        ctx.lineTo(0, height);

        ctx.closePath();
        ctx.fill();

        ctx.restore();
    }

    // ============================================================
    // PLANT
    // ============================================================

    class Plant {
        constructor() {
            this.x = random(-30, width + 30);

            this.baseY =
                height * random(0.84, 0.93);

            this.height =
                random(45, 150);

            this.width =
                random(0.7, 1.5);

            this.growth =
                random(0, 1);

            this.growthSpeed =
                random(0.00003, 0.00008);

            this.sway =
                random(0.8, 2.2);

            this.phase =
                random(0, Math.PI * 2);

            this.type =
                Math.floor(random(0, 4));

            this.leaves =
                Math.floor(random(3, 7));

            this.opacity =
                random(0.45, 0.9);
        }

        update(time) {
            this.growth += this.growthSpeed * 16;

            if (this.growth > 1) {
                this.growth = 1;
            }
        }

        draw(time, state) {
            const growth =
                easeInOut(this.growth);

            const h =
                this.height * growth;

            if (h < 2) return;

            const wind =
                Math.sin(
                    time * 0.0015 +
                    this.phase
                ) * this.sway;

            const x =
                this.x + wind;

            const y =
                this.baseY - h;

            ctx.save();

            ctx.globalAlpha =
                this.opacity;

            // Stem
            ctx.strokeStyle =
                state.daylight > 0.2
                    ? "#3C7A45"
                    : "#214C34";

            ctx.lineWidth =
                2.5 * this.width;

            ctx.lineCap = "round";

            ctx.beginPath();

            ctx.moveTo(
                this.x,
                this.baseY
            );

            ctx.quadraticCurveTo(
                this.x + wind * 0.3,
                this.baseY - h * 0.5,
                x,
                y
            );

            ctx.stroke();

            // Leaves
            for (
                let i = 0;
                i < this.leaves;
                i++
            ) {
                const t =
                    (i + 1) /
                    (this.leaves + 1);

                const leafY =
                    this.baseY - h * t;

                const leafX =
                    this.x +
                    wind * t;

                const side =
                    i % 2 === 0 ? -1 : 1;

                this.drawLeaf(
                    leafX,
                    leafY,
                    side,
                    this.width,
                    state
                );
            }

            // Flower / crop head
            if (
                this.type === 1 ||
                this.type === 3
            ) {
                ctx.fillStyle =
                    this.type === 1
                        ? "#E8B94B"
                        : "#D97C91";

                ctx.beginPath();

                ctx.arc(
                    x,
                    y,
                    4 * this.width,
                    0,
                    Math.PI * 2
                );

                ctx.fill();
            }

            ctx.restore();
        }

        drawLeaf(
            x,
            y,
            side,
            scale,
            state
        ) {
            ctx.save();

            ctx.translate(x, y);

            ctx.rotate(
                side *
                (0.3 +
                    Math.sin(
                        Date.now() * 0.001 +
                        this.phase
                    ) *
                    0.05)
            );

            ctx.scale(
                side * scale,
                scale
            );

            ctx.fillStyle =
                state.daylight > 0.2
                    ? "#4F914E"
                    : "#2C5C3C";

            ctx.beginPath();

            ctx.moveTo(0, 0);

            ctx.quadraticCurveTo(
                12,
                -9,
                20,
                0
            );

            ctx.quadraticCurveTo(
                11,
                10,
                0,
                0
            );

            ctx.fill();

            ctx.restore();
        }
    }

    // ============================================================
    // FALLING LEAVES
    // ============================================================

    class FallingLeaf {
        constructor(reset = false) {
            this.reset(reset);
        }

        reset(initial = false) {
            this.x =
                random(0, width);

            this.y =
                initial
                    ? random(-height, height)
                    : random(-100, -20);

            this.size =
                random(3, 8);

            this.speed =
                random(0.5, 1.5);

            this.rotation =
                random(0, Math.PI * 2);

            this.rotationSpeed =
                random(-0.04, 0.04);

            this.swing =
                random(10, 30);

            this.phase =
                random(0, Math.PI * 2);

            this.opacity =
                random(0.35, 0.8);

            this.color =
                Math.random() > 0.5
                    ? "#6C9B51"
                    : "#8FAF5A";
        }

        update(time) {
            this.y += this.speed;

            this.x +=
                Math.sin(
                    time * 0.001 +
                    this.phase
                ) * 0.35;

            this.rotation +=
                this.rotationSpeed;

            if (this.y > height + 20) {
                this.reset();
            }
        }

        draw() {
            ctx.save();

            ctx.translate(
                this.x,
                this.y
            );

            ctx.rotate(
                this.rotation
            );

            ctx.globalAlpha =
                this.opacity;

            ctx.fillStyle =
                this.color;

            ctx.beginPath();

            ctx.moveTo(
                0,
                -this.size
            );

            ctx.quadraticCurveTo(
                this.size * 1.5,
                -this.size * 0.3,
                0,
                this.size
            );

            ctx.quadraticCurveTo(
                -this.size * 1.5,
                -this.size * 0.3,
                0,
                -this.size
            );

            ctx.fill();

            ctx.restore();
        }
    }

    // ============================================================
    // POLLINATING INSECTS
    // ============================================================

    class Insect {
        constructor() {
            this.reset();
        }

        reset() {
            this.x =
                random(0, width);

            this.y =
                random(
                    height * 0.25,
                    height * 0.75
                );

            this.targetX =
                random(0, width);

            this.targetY =
                random(
                    height * 0.35,
                    height * 0.75
                );

            this.speed =
                random(0.6, 1.5);

            this.size =
                random(2.5, 4);

            this.phase =
                random(0, Math.PI * 2);

            this.wingPhase =
                random(0, Math.PI * 2);

            this.changeTargetTime =
                random(1500, 4000);

            this.lastTargetChange =
                performance.now();

            this.type =
                Math.random() > 0.45
                    ? "bee"
                    : "butterfly";
        }

        chooseTarget() {
            // Prefer plants so insects look like
            // they are actually pollinating.
            if (plants.length > 0) {
                const plant =
                    plants[
                    Math.floor(
                        Math.random() *
                        plants.length
                    )
                    ];

                this.targetX =
                    plant.x;

                this.targetY =
                    plant.baseY -
                    plant.height *
                    plant.growth *
                    random(0.2, 0.9);
            } else {
                this.targetX =
                    random(0, width);

                this.targetY =
                    random(
                        height * 0.3,
                        height * 0.8
                    );
            }
        }

        update(time) {
            if (
                time -
                this.lastTargetChange >
                this.changeTargetTime
            ) {
                this.chooseTarget();

                this.lastTargetChange =
                    time;

                this.changeTargetTime =
                    random(1500, 4500);
            }

            const dx =
                this.targetX -
                this.x;

            const dy =
                this.targetY -
                this.y;

            const distance =
                Math.sqrt(
                    dx * dx +
                    dy * dy
                );

            if (distance > 3) {
                this.x +=
                    (dx / distance) *
                    this.speed;

                this.y +=
                    (dy / distance) *
                    this.speed;
            }

            // Natural hovering movement
            this.y +=
                Math.sin(
                    time * 0.006 +
                    this.phase
                ) * 0.35;

            this.x +=
                Math.cos(
                    time * 0.004 +
                    this.phase
                ) * 0.2;

            this.wingPhase +=
                0.35;
        }

        draw(time, state) {
            const night =
                1 - state.daylight;

            // Insects become less visible at night.
            if (night > 0.7) return;

            ctx.save();

            ctx.translate(
                this.x,
                this.y
            );

            const angle =
                Math.atan2(
                    this.targetY - this.y,
                    this.targetX - this.x
                );

            ctx.rotate(angle);

            ctx.globalAlpha =
                clamp(
                    state.daylight * 2,
                    0,
                    1
                );

            // Wings
            const wingFlap =
                Math.sin(
                    this.wingPhase
                ) * 0.5;

            ctx.fillStyle =
                this.type === "bee"
                    ? "rgba(235,245,220,0.65)"
                    : "rgba(220,245,255,0.55)";

            ctx.beginPath();

            ctx.ellipse(
                0,
                -this.size,
                this.size * 1.5,
                this.size * 0.7,
                wingFlap,
                0,
                Math.PI * 2
            );

            ctx.fill();

            ctx.beginPath();

            ctx.ellipse(
                0,
                this.size,
                this.size * 1.5,
                this.size * 0.7,
                -wingFlap,
                0,
                Math.PI * 2
            );

            ctx.fill();

            // Body
            ctx.fillStyle =
                this.type === "bee"
                    ? "#D8A72B"
                    : "#8D6B8E";

            ctx.beginPath();

            ctx.ellipse(
                0,
                0,
                this.size * 1.5,
                this.size * 0.75,
                0,
                0,
                Math.PI * 2
            );

            ctx.fill();

            // Bee stripes
            if (this.type === "bee") {
                ctx.strokeStyle =
                    "#332C22";

                ctx.lineWidth = 1;

                ctx.beginPath();

                ctx.moveTo(
                    -this.size * 0.3,
                    -this.size * 0.6
                );

                ctx.lineTo(
                    -this.size * 0.3,
                    this.size * 0.6
                );

                ctx.stroke();

                ctx.beginPath();

                ctx.moveTo(
                    this.size * 0.4,
                    -this.size * 0.6
                );

                ctx.lineTo(
                    this.size * 0.4,
                    this.size * 0.6
                );

                ctx.stroke();
            }

            ctx.restore();
        }
    }

    // ============================================================
    // BACKGROUND PARTICLES
    // ============================================================

    class Particle {
        constructor() {
            this.x =
                Math.random() * width;

            this.y =
                Math.random() * height;

            this.vx =
                (Math.random() - 0.5) *
                0.25;

            this.vy =
                (Math.random() - 0.5) *
                0.25;

            this.radius =
                Math.random() * 1.4 +
                0.5;

            this.opacity =
                Math.random() * 0.25 +
                0.05;
        }

        update() {
            this.x += this.vx;
            this.y += this.vy;

            if (this.x < 0)
                this.x = width;

            if (this.x > width)
                this.x = 0;

            if (this.y < 0)
                this.y = height;

            if (this.y > height)
                this.y = 0;
        }

        draw(state) {
            const night =
                1 - state.daylight;

            ctx.beginPath();

            ctx.arc(
                this.x,
                this.y,
                this.radius,
                0,
                Math.PI * 2
            );

            ctx.fillStyle =
                night > 0.5
                    ? `rgba(180,215,195,${this.opacity})`
                    : `rgba(47,107,79,${this.opacity})`;

            ctx.fill();
        }
    }

    // ============================================================
    // CREATE WORLD
    // ============================================================

    function createWorld() {
        plants = [];
        leaves = [];
        insects = [];
        particles = [];

        const plantCount =
            Math.min(
                CONFIG.plantCount,
                Math.max(
                    8,
                    Math.floor(width / 70)
                )
            );

        for (
            let i = 0;
            i < plantCount;
            i++
        ) {
            plants.push(
                new Plant()
            );
        }

        for (
            let i = 0;
            i < CONFIG.leafCount;
            i++
        ) {
            leaves.push(
                new FallingLeaf(true)
            );
        }

        const insectCount =
            Math.min(
                CONFIG.insectCount,
                Math.max(
                    3,
                    Math.floor(width / 180)
                )
            );

        for (
            let i = 0;
            i < insectCount;
            i++
        ) {
            insects.push(
                new Insect()
            );
        }

        const particleCount =
            Math.min(
                CONFIG.particleCount,
                Math.max(
                    15,
                    Math.floor(
                        (width * height) /
                        25000
                    )
                )
            );

        for (
            let i = 0;
            i < particleCount;
            i++
        ) {
            particles.push(
                new Particle()
            );
        }
    }

    // ============================================================
    // ANIMATE
    // ============================================================

    function animate(time) {
        const progress =
            getDayProgress(time);

        const state =
            getSkyState(progress);

        // BRIDGE TO THEME HANDLER: Update theme based on canvas sun position
        if (typeof window.updatePlantVisionTheme === "function") {
            window.updatePlantVisionTheme(state.daylight);
        }

        // Background
        drawSky(state);

        // Stars / moon / sun
        drawStars(
            state,
            time
        );

        drawMoon(state);

        drawSun(state);

        // Background particles
        for (const particle of particles) {
            particle.update();
            particle.draw(state);
        }

        // Subtle particle connections
        for (
            let i = 0;
            i < particles.length;
            i++
        ) {
            for (
                let j = i + 1;
                j < particles.length;
                j++
            ) {
                const dx =
                    particles[i].x -
                    particles[j].x;

                const dy =
                    particles[i].y -
                    particles[j].y;

                const distance =
                    Math.sqrt(
                        dx * dx +
                        dy * dy
                    );

                if (
                    distance <
                    CONFIG.connectionDistance
                ) {
                    const opacity =
                        0.05 *
                        (1 -
                            distance /
                            CONFIG.connectionDistance);

                    ctx.beginPath();

                    ctx.moveTo(
                        particles[i].x,
                        particles[i].y
                    );

                    ctx.lineTo(
                        particles[j].x,
                        particles[j].y
                    );

                    ctx.strokeStyle =
                        `rgba(47,107,79,${opacity})`;

                    ctx.lineWidth = 0.7;

                    ctx.stroke();
                }
            }
        }

        // Ground
        drawGround(state);

        // Plants
        for (const plant of plants) {
            plant.update(time);
            plant.draw(
                time,
                state
            );
        }

        // Falling leaves
        for (const leaf of leaves) {
            leaf.update(time);
            leaf.draw();
        }

        // Pollinating insects
        for (const insect of insects) {
            insect.update(time);
            insect.draw(
                time,
                state
            );
        }

        requestAnimationFrame(
            animate
        );
    }

    // ============================================================
    // START
    // ============================================================

    resize();

    requestAnimationFrame(
        animate
    );
});