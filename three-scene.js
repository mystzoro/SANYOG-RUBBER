/* ==========================================================================
   Sanyog Rubber Moulding Pvt. Ltd. - Three.js 3D Visuals & Animations Engine
   ========================================================================== */

// --- Global Config & Color Palettes ---
const PALETTE = {
    metal: 0xC0C0C0,      // Silver Steel
    rubber: 0x1A1C1F,     // Matte Dark Grey Rubber
    molten: 0xFF5700,     // Glowing Vulc-Orange
    laser: 0x00E676,      // Hologram Green
    box: 0xB08850,        // Cardboard Kraft Brown
    pallet: 0x8B5A2B      // Wood Pallet
};

// Global object to hold instances
const App3D = {
    hero: null,
    products: {},
    process: null,
    isMobile: window.innerWidth < 768
};

// Check WebGL Support
function isWebGLAvailable() {
    try {
        const canvas = document.createElement('canvas');
        return !!(window.WebGLRenderingContext && (canvas.getContext('webgl') || canvas.getContext('experimental-webgl')));
    } catch (e) {
        return false;
    }
}

// Common Materials Helper
function createMaterials() {
    return {
        steel: new THREE.MeshStandardMaterial({
            color: PALETTE.metal,
            metalness: 0.9,
            roughness: 0.15,
            name: 'steel'
        }),
        rubber: new THREE.MeshStandardMaterial({
            color: PALETTE.rubber,
            metalness: 0.05,
            roughness: 0.85,
            name: 'rubber'
        }),
        molten: new THREE.MeshBasicMaterial({
            color: PALETTE.molten,
            transparent: true,
            opacity: 0.9,
            name: 'molten'
        }),
        moltenGlow: new THREE.MeshStandardMaterial({
            color: PALETTE.molten,
            emissive: PALETTE.molten,
            emissiveIntensity: 1.5,
            roughness: 0.2,
            name: 'moltenGlow'
        }),
        laser: new THREE.MeshBasicMaterial({
            color: PALETTE.laser,
            transparent: true,
            opacity: 0.4,
            wireframe: true
        }),
        laserLine: new THREE.LineBasicMaterial({
            color: PALETTE.laser
        }),
        wood: new THREE.MeshStandardMaterial({
            color: PALETTE.pallet,
            roughness: 0.9,
            metalness: 0.1
        }),
        cardboard: new THREE.MeshStandardMaterial({
            color: PALETTE.box,
            roughness: 0.8,
            metalness: 0.0
        })
    };
}

/* ==========================================================================
   1. HERO SCENE: Rubber Molding Simulator
   ========================================================================== */
class HeroScene {
    constructor(containerId) {
        this.container = document.getElementById(containerId);
        if (!this.container) return;

        this.width = this.container.clientWidth;
        this.height = this.container.clientHeight;
        this.materials = createMaterials();
        
        // Scene, Camera, Renderer
        this.scene = new THREE.Scene();
        this.scene.background = null; // Transparent to see CSS background

        this.camera = new THREE.PerspectiveCamera(45, this.width / this.height, 0.1, 100);
        this.camera.position.set(0, 2.5, 6);

        this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
        this.renderer.setSize(this.width, this.height);
        this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
        this.renderer.shadowMap.enabled = true;
        this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
        this.container.appendChild(this.renderer.domElement);

        // Controls
        this.controls = new THREE.OrbitControls(this.camera, this.renderer.domElement);
        this.controls.enableDamping = true;
        this.controls.dampingFactor = 0.05;
        this.controls.enableZoom = false; // Prevent zooming out of layout
        this.controls.minPolarAngle = Math.PI / 4;
        this.controls.maxPolarAngle = Math.PI / 1.8;

        // Lights
        const ambientLight = new THREE.AmbientLight(0xffffff, 0.4);
        this.scene.add(ambientLight);

        const dirLight = new THREE.DirectionalLight(0xffffff, 1.2);
        dirLight.position.set(5, 10, 5);
        dirLight.castShadow = true;
        dirLight.shadow.mapSize.width = 1024;
        dirLight.shadow.mapSize.height = 1024;
        this.scene.add(dirLight);

        const fillLight = new THREE.PointLight(0xff8533, 1.0, 10);
        fillLight.position.set(-3, 2, -3);
        this.scene.add(fillLight);

        // Build Mold Machinery
        this.buildMachinery();
        
        // Setup Animation Variables
        this.animationTimer = 0;
        this.moldingPhase = 0; // 0: Open, 1: Closing, 2: Curing/Glow, 3: Opening, 4: Eject/Float
        this.phaseTimer = 0;
        this.particleSystem = null;
        this.createSteamParticles();

        // Mouse Parallax Track
        this.mouse = { x: 0, y: 0, targetX: 0, targetY: 0 };
        window.addEventListener('mousemove', (e) => {
            if (this.moldingPhase === 4) { // Only parralax when component is floating
                this.mouse.targetX = (e.clientX / window.innerWidth - 0.5) * 0.5;
                this.mouse.targetY = (e.clientY / window.innerHeight - 0.5) * 0.5;
            }
        });

        // Resize Listener
        window.addEventListener('resize', () => this.onResize());

        // Hide Loader
        const loader = document.getElementById('hero-canvas-loader');
        if (loader) loader.style.opacity = 0;

        this.animate();
    }

    buildMachinery() {
        this.machineryGroup = new THREE.Group();
        this.scene.add(this.machineryGroup);

        // 1. Lower Mold Plate
        const lowerPlateGeo = new THREE.CylinderGeometry(1.6, 1.6, 0.6, 32);
        this.lowerPlate = new THREE.Mesh(lowerPlateGeo, this.materials.steel);
        this.lowerPlate.position.y = -0.3;
        this.lowerPlate.receiveShadow = true;
        this.machineryGroup.add(this.lowerPlate);

        // Lower Mold Cavity (represented by a slightly dark ring inset)
        const cavityGeo = new THREE.CylinderGeometry(1.0, 1.0, 0.1, 32);
        const cavityMat = new THREE.MeshStandardMaterial({ color: 0x0a0c0e, roughness: 0.9 });
        const cavity = new THREE.Mesh(cavityGeo, cavityMat);
        cavity.position.y = 0.01;
        this.machineryGroup.add(cavity);

        // 2. Guide Pillars
        this.pillars = [];
        const pillarGeo = new THREE.CylinderGeometry(0.08, 0.08, 3.5, 16);
        const pillarPositions = [
            [-1.3, -1.3], [1.3, -1.3], [-1.3, 1.3], [1.3, 1.3]
        ];
        pillarPositions.forEach(pos => {
            const pillar = new THREE.Mesh(pillarGeo, this.materials.steel);
            pillar.position.set(pos[0], 1.25, pos[1]);
            pillar.castShadow = true;
            this.machineryGroup.add(pillar);
            this.pillars.push(pillar);
        });

        // 3. Upper Mold Plate
        const upperPlateGeo = new THREE.CylinderGeometry(1.6, 1.6, 0.5, 32);
        this.upperPlate = new THREE.Mesh(upperPlateGeo, this.materials.steel);
        this.upperPlate.position.y = 2.5; // Starts open
        this.upperPlate.castShadow = true;
        this.machineryGroup.add(this.upperPlate);

        // Upper Mold Core protrusion
        const coreGeo = new THREE.CylinderGeometry(0.8, 0.8, 0.2, 32);
        const core = new THREE.Mesh(coreGeo, this.materials.steel);
        core.position.y = -0.35;
        this.upperPlate.add(core);

        // 4. Raw Material Stock (Pre-vulcanized Rubber)
        const rawStockGeo = new THREE.CylinderGeometry(0.7, 0.7, 0.4, 32);
        this.rawStock = new THREE.Mesh(rawStockGeo, this.materials.molten);
        this.rawStock.position.y = 0.2;
        this.machineryGroup.add(this.rawStock);

        // 5. Cured Floating Product (Rubber Bush)
        this.productGroup = new THREE.Group();
        this.productGroup.position.y = 0.2;
        this.productGroup.visible = false;
        this.scene.add(this.productGroup);

        // Build exact structural Rubber Bush
        // Outer Steel Sleeve
        const outerSleeveGeo = new THREE.CylinderGeometry(0.9, 0.9, 1.0, 32, 1, true); // Hollow cylinder
        const outerSleeve = new THREE.Mesh(outerSleeveGeo, this.materials.steel);
        outerSleeve.castShadow = true;
        this.productGroup.add(outerSleeve);

        // Inner Steel Sleeve (solid tube protruding slightly)
        const innerSleeveGeo = new THREE.CylinderGeometry(0.4, 0.4, 1.2, 32);
        const innerSleeve = new THREE.Mesh(innerSleeveGeo, this.materials.steel);
        innerSleeve.castShadow = true;
        this.productGroup.add(innerSleeve);

        // Rubber core bonded in-between
        const rubberCoreGeo = new THREE.CylinderGeometry(0.88, 0.88, 0.95, 32);
        const rubberCore = new THREE.Mesh(rubberCoreGeo, this.materials.rubber);
        rubberCore.castShadow = true;
        this.productGroup.add(rubberCore);
    }

    createSteamParticles() {
        const particleCount = 25;
        const geometry = new THREE.BufferGeometry();
        const positions = new Float32Array(particleCount * 3);
        const velocities = [];

        for (let i = 0; i < particleCount; i++) {
            positions[i * 3] = 0;
            positions[i * 3 + 1] = 0.05;
            positions[i * 3 + 2] = 0;
            velocities.push({
                x: (Math.random() - 0.5) * 0.5,
                y: 0.5 + Math.random() * 0.8,
                z: (Math.random() - 0.5) * 0.5,
                age: 0,
                life: 30 + Math.random() * 40
            });
        }

        geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
        
        // Simple canvas texture for soft puff
        const canvas = document.createElement('canvas');
        canvas.width = 16;
        canvas.height = 16;
        const ctx = canvas.getContext('2d');
        const grad = ctx.createRadialGradient(8, 8, 0, 8, 8, 8);
        grad.addColorStop(0, 'rgba(240, 240, 240, 0.3)');
        grad.addColorStop(1, 'rgba(240, 240, 240, 0)');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, 16, 16);
        const texture = new THREE.CanvasTexture(canvas);

        const material = new THREE.PointsMaterial({
            size: 0.6,
            map: texture,
            transparent: true,
            blending: THREE.NormalBlending,
            depthWrite: false
        });

        this.particles = new THREE.Points(geometry, material);
        this.particles.visible = false;
        this.scene.add(this.particles);
        this.particleVelocities = velocities;
    }

    updateSteamParticles() {
        if (!this.particles.visible) return;

        const positions = this.particles.geometry.attributes.position.array;
        const count = positions.length / 3;

        for (let i = 0; i < count; i++) {
            const vel = this.particleVelocities[i];
            
            positions[i * 3] += vel.x * 0.03;
            positions[i * 3 + 1] += vel.y * 0.03;
            positions[i * 3 + 2] += vel.z * 0.03;

            vel.age++;
            if (vel.age >= vel.life) {
                // Reset particle to mold line
                const angle = Math.random() * Math.PI * 2;
                const radius = 1.0;
                positions[i * 3] = Math.cos(angle) * radius;
                positions[i * 3 + 1] = 0.05;
                positions[i * 3 + 2] = Math.sin(angle) * radius;
                vel.x = (Math.random() - 0.5) * 0.2;
                vel.y = 0.3 + Math.random() * 0.6;
                vel.z = (Math.random() - 0.5) * 0.2;
                vel.age = 0;
            }
        }
        this.particles.geometry.attributes.position.needsUpdate = true;
    }

    animate() {
        requestAnimationFrame(() => this.animate());

        this.phaseTimer += 0.016; // Approx 60fps increments

        // State Machine for the Molding Simulator
        switch (this.moldingPhase) {
            case 0: // 1. Open State & Inserting Raw Stock
                this.upperPlate.position.y = 2.5;
                this.rawStock.visible = true;
                this.rawStock.scale.set(1, 1, 1);
                this.rawStock.position.y = 0.2;
                this.rawStock.material.color.setHex(PALETTE.molten);
                this.rawStock.material.opacity = 0.8;
                this.productGroup.visible = false;
                this.particles.visible = false;
                
                if (this.phaseTimer > 1.5) {
                    this.moldingPhase = 1;
                    this.phaseTimer = 0;
                }
                break;

            case 1: // 2. Mold Press Closing
                const closeRatio = Math.min(this.phaseTimer / 1.2, 1.0);
                // Linear interpolation for closing
                this.upperPlate.position.y = 2.5 - (closeRatio * 2.1); // descend from 2.5 to 0.4
                
                if (closeRatio >= 0.8) {
                    // Squish raw stock
                    const squish = 1.0 - ((closeRatio - 0.8) / 0.2) * 0.8; // scale down
                    this.rawStock.scale.y = squish;
                    this.rawStock.position.y = 0.1 * squish;
                }

                if (closeRatio >= 1.0) {
                    this.moldingPhase = 2;
                    this.phaseTimer = 0;
                    // Trigger haptic rumble / visual shake if desired
                }
                break;

            case 2: // 3. Vulcanization Curing under heat (Glowing)
                this.upperPlate.position.y = 0.4;
                this.rawStock.scale.y = 0.2;
                this.rawStock.position.y = 0.02;
                
                // Animate glowing color to simulate high-temperature curing
                const pulse = Math.abs(Math.sin(this.phaseTimer * 6));
                this.rawStock.material.color.setRGB(1.0, 0.2 + pulse * 0.4, 0.0);
                this.rawStock.material.opacity = 0.9;
                
                // Show a tiny bit of steam particles leaking
                if (this.phaseTimer > 0.5) {
                    this.particles.visible = true;
                }
                this.updateSteamParticles();

                if (this.phaseTimer > 2.2) {
                    this.moldingPhase = 3;
                    this.phaseTimer = 0;
                    
                    // Instantly convert stock mesh appearance inside the mold to matte rubber
                    this.rawStock.visible = false;
                    this.productGroup.position.set(0, 0.2, 0);
                    this.productGroup.rotation.set(0, 0, 0);
                    this.productGroup.visible = true;
                }
                break;

            case 3: // 4. Mold Press Opening
                const openRatio = Math.min(this.phaseTimer / 1.0, 1.0);
                this.upperPlate.position.y = 0.4 + (openRatio * 2.1); // ascend to 2.5
                
                this.updateSteamParticles();
                if (openRatio > 0.5) {
                    this.particles.visible = false; // fade steam
                }

                if (openRatio >= 1.0) {
                    this.moldingPhase = 4;
                    this.phaseTimer = 0;
                }
                break;

            case 4: // 5. Component Ejecting & Floating Interactive Parallax
                this.upperPlate.position.y = 2.5;
                
                // Eject animation
                if (this.phaseTimer < 1.0) {
                    const ejectRatio = this.phaseTimer / 1.0;
                    // Cubic ease out eject
                    const t = 1 - Math.pow(1 - ejectRatio, 3);
                    this.productGroup.position.y = 0.2 + (t * 1.3); // rise to y = 1.5
                    
                    // Rotate upward as it ejects
                    this.productGroup.rotation.x = t * Math.PI * 0.25;
                    this.productGroup.rotation.y = t * Math.PI * 0.5;
                } else {
                    // Floating idle with mouse parallax
                    const floatOffset = Math.sin(this.phaseTimer * 2.0) * 0.1;
                    this.productGroup.position.y = 1.5 + floatOffset;
                    
                    // Slow idle spin
                    this.productGroup.rotation.y += 0.005;
                    
                    // Apply smooth mouse tracking parallax
                    this.mouse.x += (this.mouse.targetX - this.mouse.x) * 0.08;
                    this.mouse.y += (this.mouse.targetY - this.mouse.y) * 0.08;
                    
                    this.productGroup.rotation.x = Math.PI * 0.25 + this.mouse.y;
                    this.productGroup.rotation.z = this.mouse.x;
                }

                if (this.phaseTimer > 6.0) { // Keep floating for 6 seconds
                    // Phase resets
                    this.moldingPhase = 0;
                    this.phaseTimer = 0;
                }
                break;
        }

        // Standard Orbit controls update
        this.controls.update();
        
        // Render Scene
        this.renderer.render(this.scene, this.camera);
    }

    onResize() {
        this.width = this.container.clientWidth;
        this.height = this.container.clientHeight;
        
        this.camera.aspect = this.width / this.height;
        this.camera.updateProjectionMatrix();
        
        this.renderer.setSize(this.width, this.height);
    }
}


/* ==========================================================================
   2. PRODUCT MINI SCENES: Rotating Cards previews
   ========================================================================== */
class ProductCardScene {
    constructor(containerId, productType) {
        this.container = document.getElementById(containerId);
        if (!this.container) return;

        this.width = this.container.clientWidth;
        this.height = this.container.clientHeight;
        this.productType = productType;
        this.materials = createMaterials();
        this.hovering = false;

        // Scene Setup
        this.scene = new THREE.Scene();
        this.camera = new THREE.PerspectiveCamera(40, this.width / this.height, 0.1, 10);
        this.camera.position.set(0, 1.8, 3.5);

        this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
        this.renderer.setSize(this.width, this.height);
        this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
        this.container.appendChild(this.renderer.domElement);

        this.camera.lookAt(0, 0, 0);

        // Lights
        const ambient = new THREE.AmbientLight(0xffffff, 0.6);
        this.scene.add(ambient);

        const light1 = new THREE.DirectionalLight(0xffffff, 1.0);
        light1.position.set(5, 5, 2);
        this.scene.add(light1);

        const rimLight = new THREE.DirectionalLight(0xff8533, 0.4); // Subtle orange rim highlight
        rimLight.position.set(-5, 2, -2);
        this.scene.add(rimLight);

        // Build specific product mesh
        this.buildMesh();

        // Mouse listeners on card container to trigger spin speed-up
        const cardParent = this.container.closest('.product-card');
        if (cardParent) {
            cardParent.addEventListener('mouseenter', () => this.hovering = true);
            cardParent.addEventListener('mouseleave', () => this.hovering = false);
            // Touch support
            cardParent.addEventListener('touchstart', () => this.hovering = true, {passive: true});
            cardParent.addEventListener('touchend', () => this.hovering = false, {passive: true});
        }

        // Responsive resizing
        window.addEventListener('resize', () => this.onResize());

        // Hide card loader
        const loader = this.container.previousElementSibling;
        if (loader && loader.classList.contains('card-loader')) {
            loader.style.opacity = 0;
            setTimeout(() => loader.style.display = 'none', 500);
        }

        this.animate();
    }

    buildMesh() {
        this.modelGroup = new THREE.Group();
        this.scene.add(this.modelGroup);

        switch (this.productType) {
            case 'bush':
                // Inner Metal sleeve
                const inner = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 1.2, 24), this.materials.steel);
                inner.rotation.x = Math.PI / 2;
                this.modelGroup.add(inner);

                // Rubber central block
                const rubber = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.95, 24), this.materials.rubber);
                rubber.rotation.x = Math.PI / 2;
                this.modelGroup.add(rubber);

                // Outer Metal sleeve
                const outer = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.6, 0.85, 24, 1, true), this.materials.steel);
                outer.rotation.x = Math.PI / 2;
                this.modelGroup.add(outer);
                break;

            case 'mount':
                // Engine/Vibration Mount
                // Metal Top Flange Plate
                const basePlate = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.1, 1.3), this.materials.steel);
                basePlate.position.y = -0.55;
                this.modelGroup.add(basePlate);

                // Bottom Flange Plate
                const topPlate = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.1, 0.9), this.materials.steel);
                topPlate.position.y = 0.35;
                this.modelGroup.add(topPlate);

                // Threaded Stud Bolt (Top)
                const stud = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.6, 12), this.materials.steel);
                stud.position.y = 0.65;
                this.modelGroup.add(stud);

                // Main Rubber Damper body in center (Conical)
                const core = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.6, 0.8, 24), this.materials.rubber);
                core.position.y = -0.1;
                this.modelGroup.add(core);
                break;

            case 'seal':
                // A massive high-precision O-Ring Seal
                const torusGeo = new THREE.TorusGeometry(0.6, 0.16, 24, 64);
                const torus = new THREE.Mesh(torusGeo, this.materials.rubber);
                torus.rotation.x = Math.PI / 2.5; // Angled preview
                this.modelGroup.add(torus);
                break;

            case 'custom':
                // Convoluted Protective Rubber Bellows
                // Created via Lathe Geometry for premium precise modeling
                const points = [];
                // Generate a zig-zag profile for the bellows convolution
                const width = 0.45;
                const height = 1.0;
                const convolutions = 4;
                
                points.push(new THREE.Vector2(0.25, -height/2));
                for (let i = 0; i <= convolutions; i++) {
                    const y = -height/2 + (i / convolutions) * height;
                    if (i < convolutions) {
                        const midY = y + (0.5 / convolutions) * height;
                        points.push(new THREE.Vector2(width, y));
                        points.push(new THREE.Vector2(width - 0.15, midY));
                    }
                }
                points.push(new THREE.Vector2(0.25, height/2));

                const latheGeo = new THREE.LatheGeometry(points, 32);
                const lathe = new THREE.Mesh(latheGeo, this.materials.rubber);
                
                // Add steel fixing clamp rings at the ends
                const topClamp = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.03, 12, 24), this.materials.steel);
                topClamp.position.y = height/2 - 0.05;
                topClamp.rotation.x = Math.PI / 2;
                this.modelGroup.add(topClamp);

                const bottomClamp = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.03, 12, 24), this.materials.steel);
                bottomClamp.position.y = -height/2 + 0.05;
                bottomClamp.rotation.x = Math.PI / 2;
                this.modelGroup.add(bottomClamp);

                this.modelGroup.add(lathe);
                this.modelGroup.rotation.x = Math.PI / 6; // Angle for visual depth
                break;
        }
    }

    animate() {
        requestAnimationFrame(() => this.animate());

        // Dynamic spin rate based on mouse hover
        const spinSpeed = this.hovering ? 0.025 : 0.008;
        this.modelGroup.rotation.y += spinSpeed;
        
        // Soft hover tilt
        if (this.hovering) {
            this.modelGroup.rotation.z += (0.1 - this.modelGroup.rotation.z) * 0.1;
        } else {
            this.modelGroup.rotation.z += (0 - this.modelGroup.rotation.z) * 0.1;
        }

        this.renderer.render(this.scene, this.camera);
    }

    onResize() {
        this.width = this.container.clientWidth;
        this.height = this.container.clientHeight;
        this.camera.aspect = this.width / this.height;
        this.camera.updateProjectionMatrix();
        this.renderer.setSize(this.width, this.height);
    }
}


/* ==========================================================================
   3. MANUFACTURING PROCESS SCENE: Stage Transition Viewer
   ========================================================================== */
class ProcessScene {
    constructor(containerId) {
        this.container = document.getElementById(containerId);
        if (!this.container) return;

        this.width = this.container.clientWidth;
        this.height = this.container.clientHeight;
        this.materials = createMaterials();
        this.currentStep = 0;

        // Core WebGL Components
        this.scene = new THREE.Scene();
        this.scene.background = null;

        this.camera = new THREE.PerspectiveCamera(40, this.width / this.height, 0.1, 20);
        this.camera.position.set(0, 2.5, 5);

        this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
        this.renderer.setSize(this.width, this.height);
        this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
        this.container.appendChild(this.renderer.domElement);

        this.camera.lookAt(0, 0.3, 0);

        // Ambient and Directional Lighting
        const ambient = new THREE.AmbientLight(0xffffff, 0.4);
        this.scene.add(ambient);

        const mainLight = new THREE.DirectionalLight(0xffffff, 1.0);
        mainLight.position.set(4, 6, 3);
        this.scene.add(mainLight);

        const orangeRim = new THREE.DirectionalLight(0xff6b00, 0.6); // Warm process light
        orangeRim.position.set(-4, 2, -2);
        this.scene.add(orangeRim);

        // Process Groups (Contains models for each step)
        this.stages = [];
        this.activeModel = null;
        this.initStages();

        // Show default stage
        this.switchStage(0);

        // Resize Listener
        window.addEventListener('resize', () => this.onResize());

        // Hide loader
        const loader = document.getElementById('process-canvas-loader');
        if (loader) loader.style.opacity = 0;

        this.animate();
    }

    initStages() {
        // Stage Group Array matching steps 0 to 5
        for (let i = 0; i < 6; i++) {
            const group = new THREE.Group();
            group.visible = false;
            group.position.y = -0.5; // Base offset
            this.scene.add(group);
            this.stages.push(group);
        }

        // Build models into each stage group
        this.buildStage0(this.stages[0]); // Raw Material
        this.buildStage1(this.stages[1]); // Rubber Compounding
        this.buildStage2(this.stages[2]); // Molding
        this.buildStage3(this.stages[3]); // Finishing
        this.buildStage4(this.stages[4]); // Inspection
        this.buildStage5(this.stages[5]); // Packaging & Dispatch
    }

    // --- STAGE BUILDERS ---
    
    // Stage 0: Raw Material Procurement
    buildStage0(group) {
        // A wooden dispatch pallet
        const pallet = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.1, 1.4), this.materials.wood);
        pallet.position.y = 0.05;
        group.add(pallet);

        // Pallet deck slats (procedurally drawn via boxes)
        for (let x = -0.6; x <= 0.6; x += 0.4) {
            const slat = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.05, 1.42), this.materials.wood);
            slat.position.set(x, 0.12, 0);
            group.add(slat);
        }

        // Raw polymer blocks stacked on top
        const baleMat = new THREE.MeshStandardMaterial({ color: 0x33281E, roughness: 0.95 }); // dark crepe rubber blocks
        
        const bale1 = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.35, 0.5), baleMat);
        bale1.position.set(-0.35, 0.3, 0.15);
        bale1.rotation.y = 0.15;
        group.add(bale1);

        const bale2 = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.3, 0.5), baleMat);
        bale2.position.set(0.35, 0.28, -0.15);
        bale2.rotation.y = -0.1;
        group.add(bale2);

        // Sulfur / chemical compounding bag
        const bagGeo = new THREE.CylinderGeometry(0.2, 0.25, 0.45, 8);
        const bagMat = new THREE.MeshStandardMaterial({ color: 0xEAEAEA, roughness: 0.8 });
        const bag = new THREE.Mesh(bagGeo, bagMat);
        bag.position.set(-0.2, 0.3, -0.3);
        bag.rotation.z = Math.PI / 5;
        bag.rotation.y = 0.5;
        group.add(bag);
    }

    // Stage 1: Rubber Compounding (Banbury Mixer Rotors)
    buildStage1(group) {
        // Mixer Main Cylinder Container (Cutaway view)
        const casingGeo = new THREE.CylinderGeometry(1.0, 1.0, 1.2, 32, 1, true); // Hollow
        const casingMat = new THREE.MeshStandardMaterial({ color: 0x1f2937, roughness: 0.5, metalness: 0.7, side: THREE.DoubleSide });
        const casing = new THREE.Mesh(casingGeo, casingMat);
        casing.rotation.x = Math.PI / 2;
        casing.position.y = 0.6;
        group.add(casing);

        // Internal Rotors (Interlocking helical cylinders that spin)
        this.rotors = new THREE.Group();
        this.rotors.position.y = 0.6;
        group.add(this.rotors);

        const rotorGeo = new THREE.CylinderGeometry(0.12, 0.12, 0.8, 16);
        
        // Left Rotor
        this.rotorL = new THREE.Mesh(rotorGeo, this.materials.steel);
        this.rotorL.position.x = -0.3;
        this.rotors.add(this.rotorL);

        // Right Rotor
        this.rotorR = new THREE.Mesh(rotorGeo, this.materials.steel);
        this.rotorR.position.x = 0.3;
        this.rotors.add(this.rotorR);

        // Add mixing raw compound blades
        const compoundMat = new THREE.MeshStandardMaterial({ color: 0x151618, roughness: 0.9 });
        for (let i = 0; i < 4; i++) {
            const blade = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.2, 0.25), compoundMat);
            blade.position.y = -0.2 + (i * 0.15);
            blade.rotation.y = i * Math.PI / 4;
            if (i % 2 === 0) {
                this.rotorL.add(blade);
            } else {
                this.rotorR.add(blade);
            }
        }
    }

    // Stage 2: Molding (Compression Press Curing)
    buildStage2(group) {
        // Lower plate
        const lp = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.2, 1.4), this.materials.steel);
        lp.position.y = 0.1;
        group.add(lp);

        // Upper plate
        this.pressUpper = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.2, 1.4), this.materials.steel);
        this.pressUpper.position.y = 1.2;
        group.add(this.pressUpper);

        // Hydraulic Shaft (Top cylinder)
        const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.6, 16), this.materials.steel);
        shaft.position.y = 0.4;
        this.pressUpper.add(shaft);

        // Molten Core Glow
        this.pressGlow = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.15, 24), this.materials.moltenGlow);
        this.pressGlow.position.y = 0.25;
        this.pressGlow.scale.set(1.0, 1.0, 1.0);
        group.add(this.pressGlow);
    }

    // Stage 3: Finishing (Laser Trim/Deflashing)
    buildStage3(group) {
        // The finished product in center (Bellows)
        this.finishingPart = new THREE.Group();
        this.finishingPart.position.y = 0.65;
        group.add(this.finishingPart);

        // Draw a simple ring representing a product edge to deflash
        const part = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.6, 24), this.materials.rubber);
        this.finishingPart.add(part);

        // Flashing (Thin outer rim that needs removal)
        const flashGeo = new THREE.CylinderGeometry(0.7, 0.7, 0.02, 24);
        const flashMat = new THREE.MeshStandardMaterial({ color: 0x1A1C1F, opacity: 0.6, transparent: true });
        this.flashRing = new THREE.Mesh(flashGeo, flashMat);
        this.finishingPart.add(this.flashRing);

        // Cutting Blade / Deflashing device (Metallic bracket)
        const arm = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.1, 0.1), this.materials.steel);
        arm.position.set(-0.9, 0.65, 0);
        group.add(arm);

        const cutterBlade = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.02, 16), this.materials.steel);
        cutterBlade.position.set(-0.6, 0.65, 0);
        cutterBlade.rotation.x = Math.PI / 2;
        group.add(cutterBlade);

        // Trimming Spark System
        this.sparkSystem = null;
        this.createSparks(group);
    }

    createSparks(group) {
        const count = 10;
        const geom = new THREE.BufferGeometry();
        const positions = new Float32Array(count * 3);
        const velocities = [];

        for (let i = 0; i < count; i++) {
            positions[i * 3] = -0.55;
            positions[i * 3 + 1] = 0.65;
            positions[i * 3 + 2] = 0;
            velocities.push({
                x: 0.5 + Math.random() * 0.8,
                y: -0.2 + Math.random() * 0.4,
                z: -0.3 + Math.random() * 0.6,
                age: 0,
                life: 15 + Math.random() * 15
            });
        }
        geom.setAttribute('position', new THREE.BufferAttribute(positions, 3));
        const mat = new THREE.PointsMaterial({
            size: 0.12,
            color: PALETTE.molten,
            transparent: true,
            blending: THREE.AdditiveBlending
        });
        this.sparks = new THREE.Points(geom, mat);
        group.add(this.sparks);
        this.sparkVelocities = velocities;
    }

    updateSparks() {
        if (!this.sparks) return;
        const positions = this.sparks.geometry.attributes.position.array;
        const count = positions.length / 3;
        
        for (let i = 0; i < count; i++) {
            const vel = this.sparkVelocities[i];
            positions[i * 3] += vel.x * 0.03;
            positions[i * 3 + 1] += vel.y * 0.03;
            positions[i * 3 + 2] += vel.z * 0.03;
            
            // Gravity effect on sparks
            vel.y -= 0.015;

            vel.age++;
            if (vel.age >= vel.life) {
                // Reset spark position
                positions[i * 3] = -0.55;
                positions[i * 3 + 1] = 0.65;
                positions[i * 3 + 2] = 0;
                vel.x = 0.4 + Math.random() * 0.6;
                vel.y = 0.1 + Math.random() * 0.4;
                vel.z = -0.2 + Math.random() * 0.4;
                vel.age = 0;
            }
        }
        this.sparks.geometry.attributes.position.needsUpdate = true;
    }

    // Stage 4: Quality Inspection (Calipers & Hologram Laser check)
    buildStage4(group) {
        // A finished engine mount resting in place
        this.inspectedPart = new THREE.Group();
        this.inspectedPart.position.y = 0.55;
        group.add(this.inspectedPart);

        const mountBase = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.4, 16), this.materials.rubber);
        this.inspectedPart.add(mountBase);

        const mountStud = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.8, 12), this.materials.steel);
        mountStud.position.y = 0.4;
        this.inspectedPart.add(mountStud);

        // Holographic inspection laser projection
        const gridHelper = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.42, 16, 4, true), this.materials.laser);
        gridHelper.position.y = 0.55;
        group.add(gridHelper);

        // Caliper (Metallic inspection fork)
        this.caliperGroup = new THREE.Group();
        this.caliperGroup.position.set(0.65, 0.55, 0);
        group.add(this.caliperGroup);

        const caliperBody = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.08, 0.08), this.materials.steel);
        caliperBody.position.x = 0.4;
        this.caliperGroup.add(caliperBody);

        const caliperJawTop = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.35, 0.08), this.materials.steel);
        caliperJawTop.position.set(0.05, 0.13, 0);
        this.caliperGroup.add(caliperJawTop);
        
        const caliperJawBottom = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.35, 0.08), this.materials.steel);
        caliperJawBottom.position.set(0.05, -0.13, 0);
        this.caliperGroup.add(caliperJawBottom);
    }

    // Stage 5: Packaging & Dispatch
    buildStage5(group) {
        // An open cardboard box
        const boxBase = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.7, 1.0), this.materials.cardboard);
        boxBase.position.y = 0.35;
        group.add(boxBase);

        // Flaps (four panels rotated outward)
        const flapGeo = new THREE.BoxGeometry(1.0, 0.02, 0.35);
        
        const flap1 = new THREE.Mesh(flapGeo, this.materials.cardboard);
        flap1.position.set(0, 0.7, 0.5);
        flap1.rotation.x = Math.PI / 4;
        group.add(flap1);

        const flap2 = new THREE.Mesh(flapGeo, this.materials.cardboard);
        flap2.position.set(0, 0.7, -0.5);
        flap2.rotation.x = -Math.PI / 4;
        group.add(flap2);

        // Inside parts peaking out
        const packedBushGeo = new THREE.CylinderGeometry(0.18, 0.18, 0.3, 12);
        const pb1 = new THREE.Mesh(packedBushGeo, this.materials.rubber);
        pb1.position.set(-0.25, 0.55, -0.15);
        pb1.rotation.set(Math.PI/3, 0.2, 0.4);
        group.add(pb1);

        const pb2 = new THREE.Mesh(packedBushGeo, this.materials.rubber);
        pb2.position.set(0.2, 0.58, 0.2);
        pb2.rotation.set(0.4, -0.3, Math.PI/2);
        group.add(pb2);

        const pb3 = new THREE.Mesh(packedBushGeo, this.materials.steel);
        pb3.position.set(-0.05, 0.52, 0.1);
        pb3.rotation.set(0.2, 0.8, -0.1);
        group.add(pb3);
    }

    // --- TRANSITIONS & ACTIONS ---

    switchStage(stepIndex) {
        if (stepIndex < 0 || stepIndex > 5) return;
        this.currentStep = stepIndex;

        // Hide all stages
        this.stages.forEach((stage, idx) => {
            if (idx === stepIndex) {
                stage.visible = true;
                // Transition Entrance
                stage.scale.set(0.01, 0.01, 0.01);
                stage.rotation.y = -Math.PI / 2;
                
                // Keep reference of current active group
                this.activeModel = stage;
            } else {
                stage.visible = false;
            }
        });
        
        // Reset timers
        this.stageTimer = 0;
    }

    animate() {
        requestAnimationFrame(() => this.animate());

        if (this.activeModel) {
            // Smooth entrance scaling
            this.activeModel.scale.x += (1.0 - this.activeModel.scale.x) * 0.12;
            this.activeModel.scale.y += (1.0 - this.activeModel.scale.y) * 0.12;
            this.activeModel.scale.z += (1.0 - this.activeModel.scale.z) * 0.12;
            
            // Rotation transition
            this.activeModel.rotation.y += (0 - this.activeModel.rotation.y) * 0.1;
        }

        // Action anims for individual models
        this.stageTimer = (this.stageTimer || 0) + 0.016;

        switch (this.currentStep) {
            case 0: // Raw materials hover drift
                if (this.activeModel) {
                    this.activeModel.position.y = -0.5 + Math.sin(this.stageTimer) * 0.03;
                }
                break;

            case 1: // Mixing Rotors turning
                if (this.rotorL && this.rotorR) {
                    this.rotorL.rotation.y -= 0.04;
                    this.rotorR.rotation.y += 0.04;
                }
                break;

            case 2: // Compression press cycling
                if (this.pressUpper && this.pressGlow) {
                    const cycle = Math.sin(this.stageTimer * 2.5); // ranges -1 to 1
                    
                    // Move upper jaw up and down
                    this.pressUpper.position.y = 1.0 + (cycle * 0.35); // oscillates between 0.65 and 1.35
                    
                    // Scale glowing rubber thickness based on plate distance
                    const closeness = (1.35 - this.pressUpper.position.y) / 0.7; // ratio 0 to 1
                    this.pressGlow.scale.y = 1.0 - (closeness * 0.7); // thin down
                    this.pressGlow.scale.x = 1.0 + (closeness * 0.25); // expand outward
                    this.pressGlow.scale.z = 1.0 + (closeness * 0.25);
                }
                break;

            case 3: // Laser Trimming / Sparks
                if (this.finishingPart) {
                    this.finishingPart.rotation.y += 0.015; // rotate component
                    this.updateSparks();
                }
                break;

            case 4: // Caliper measurement slide & grid pulse
                if (this.caliperGroup) {
                    const slide = Math.sin(this.stageTimer * 2.0) * 0.2; // oscillate
                    this.caliperGroup.position.x = 0.65 + slide; // caliper pushes in and out
                }
                break;

            case 5: // Packing crate slow rotate
                if (this.activeModel) {
                    this.activeModel.rotation.y = Math.sin(this.stageTimer * 0.5) * 0.15;
                }
                break;
        }

        this.renderer.render(this.scene, this.camera);
    }

    onResize() {
        this.width = this.container.clientWidth;
        this.height = this.container.clientHeight;
        this.camera.aspect = this.width / this.height;
        this.camera.updateProjectionMatrix();
        this.renderer.setSize(this.width, this.height);
    }
}


/* ==========================================================================
   INITIALIZATION LAUNCHER
   ========================================================================== */
window.addEventListener('DOMContentLoaded', () => {
    // 1. Initial WebGL availability check
    if (!isWebGLAvailable()) {
        console.warn("WebGL not supported by browser. Falling back to static visual layout.");
        
        // Hide loader boxes, show static image fallback
        const loaders = document.querySelectorAll('.canvas-loader');
        loaders.forEach(ldr => {
            ldr.innerHTML = '<i class="fas fa-triangle-exclamation" style="font-size:2rem;color:#FF6B00;"></i><p>3D Content unavailable. Rendering static overview...</p>';
        });
        return;
    }

    // 2. Initialize Hero Canvas molding animation
    try {
        App3D.hero = new HeroScene('hero-canvas-container');
    } catch (err) {
        console.error("Failed to initialize Hero 3D System:", err);
    }

    // 3. Initialize Product Cards Rotating thumbnail canvases
    const productTypes = ['bush', 'mount', 'seal', 'custom'];
    productTypes.forEach(pType => {
        try {
            App3D.products[pType] = new ProductCardScene(`product-canvas-${pType}`, pType);
        } catch (err) {
            console.error(`Failed to initialize Product 3D Card for ${pType}:`, err);
        }
    });

    // 4. Initialize Manufacturing Process Canvas
    try {
        App3D.process = new ProcessScene('process-canvas');
    } catch (err) {
        console.error("Failed to initialize Manufacturing Process 3D Canvas:", err);
    }
});
