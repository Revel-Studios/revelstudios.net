/**
 * @fileoverview Revel Studios 404 Engine | Debris & Destruction
 */

import * as THREE from 'three';
import { FontLoader } from 'three/addons/loaders/FontLoader.js';
import { TextGeometry } from 'three/addons/geometries/TextGeometry.js';

class Core404 {
    constructor() {
        this.dom = {
            app: document.getElementById('app'),
            canvas: document.getElementById('bg-canvas')
        };

        this.state = {
            mouse: new THREE.Vector2(),
            targetMouse: new THREE.Vector2(),
            clock: new THREE.Clock(),
            speed: 0,
            targetSpeed: 0.12,
            introProgress: 0,
            ready: false,
            glitchStrength: 0,
            isDragging: false,
            userRotation: 0,

            corruptionLevel: 0,
            maxCorruption: 20,
            isBroken: false
        };

        this.hallSegments = [];
        this.particles = [];
        this.segmentLength = 60;
        this.numSegments = 4;

        this._initEngine();
        this._buildStage();
        this._bindEvents();
        this._render();
    }

    _initEngine() {
        this.scene = new THREE.Scene();
        this.scene.background = new THREE.Color(0x000000);
        this.scene.fog = new THREE.Fog(0x000000, 0, 20);

        this.camera = new THREE.PerspectiveCamera(50, window.innerWidth / window.innerHeight, 0.1, 1000);
        this.camera.position.set(0, 0, 40);

        this.renderer = new THREE.WebGLRenderer({
            canvas: this.dom.canvas,
            powerPreference: "high-performance",
            antialias: true
        });

        this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
        this.renderer.setSize(window.innerWidth, window.innerHeight);
    }

    _createHallSegment(zOffset) {
        const group = new THREE.Group();
        const hallWidth = 24;
        const hallHeight = 14;

        const wallMat = new THREE.MeshStandardMaterial({ color: 0x444444, roughness: 0.6 });
        const floorMat = new THREE.MeshStandardMaterial({ color: 0x222222, roughness: 0.2, metalness: 0.4 });

        const floor = new THREE.Mesh(new THREE.PlaneGeometry(hallWidth, this.segmentLength), floorMat);
        floor.rotation.x = -Math.PI / 2;
        floor.position.y = -hallHeight / 2;
        group.add(floor);

        const ceiling = new THREE.Mesh(new THREE.PlaneGeometry(hallWidth, this.segmentLength), wallMat);
        ceiling.rotation.x = Math.PI / 2;
        ceiling.position.y = hallHeight / 2;
        group.add(ceiling);

        const wallL = new THREE.Mesh(new THREE.PlaneGeometry(this.segmentLength, hallHeight), wallMat);
        wallL.rotation.y = Math.PI / 2;
        wallL.position.x = -hallWidth / 2;
        group.add(wallL);

        const wallR = new THREE.Mesh(new THREE.PlaneGeometry(this.segmentLength, hallHeight), wallMat);
        wallR.rotation.y = -Math.PI / 2;
        wallR.position.x = hallWidth / 2;
        group.add(wallR);

        const light = new THREE.PointLight(0xffffff, 50, 60);
        light.position.set(0, 5, 0);
        group.add(light);

        const gLight = new THREE.PointLight(0x00ffff, 0, 40);
        gLight.position.set(0, -2, 0);
        group.add(gLight);
        group.glitchLight = gLight;

        group.position.z = zOffset;
        this.scene.add(group);
        return group;
    }

    _buildStage() {
        this.scene.add(new THREE.AmbientLight(0xffffff, 0.6));

        for (let i = 0; i < this.numSegments; i++) {
            this.hallSegments.push(this._createHallSegment(-i * this.segmentLength));
        }

        this.textGroup = new THREE.Group();
        this.textGroup.scale.set(0.001, 0.001, 0.001);

        const loader = new FontLoader();
        loader.load('https://unpkg.com/three@0.160.0/examples/fonts/helvetiker_bold.typeface.json', (font) => {
            const fontParams = { font: font, size: 1.8, height: 0.4, curveSegments: 24, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.04 };
            this.textMat = new THREE.MeshBasicMaterial({ color: 0xffffff });

            const geo = new TextGeometry('404', fontParams);
            geo.center();
            this.textMesh = new THREE.Mesh(geo, this.textMat);
            this.textGroup.add(this.textMesh);

            this.scene.add(this.textGroup);
            this.state.ready = true;

            if (this.dom.app) this.dom.app.classList.add('is-ready');
        });
    }

    _emitDebris(count, pos, force = 1) {
        const geo = new THREE.BoxGeometry(0.1, 0.1, 0.1);
        const mat = new THREE.MeshBasicMaterial({ color: Math.random() > 0.5 ? 0x00ffff : 0xff00ff });

        for (let i = 0; i < count; i++) {
            const p = new THREE.Mesh(geo, mat);
            p.position.copy(pos);
            p.position.x += (Math.random() - 0.5) * 2;
            p.position.y += (Math.random() - 0.5) * 1;

            p.userData.velocity = new THREE.Vector3(
                (Math.random() - 0.5) * 0.2 * force,
                (Math.random() - 0.5) * 0.2 * force,
                (Math.random() - 0.5) * 0.2 * force
            );
            p.userData.life = 1.0;

            this.scene.add(p);
            this.particles.push(p);
        }
    }

    _manualGlitch() {
        if (this.state.isBroken) return;

        this.state.corruptionLevel++;
        this._emitDebris(Math.floor(this.state.corruptionLevel / 2) + 2, this.textGroup.position, 1);

        const intensityMult = 1 + (this.state.corruptionLevel / this.state.maxCorruption);
        this.state.glitchStrength = 1.8 * intensityMult;

        document.body.classList.add('screen-corrupted');
        setTimeout(() => document.body.classList.remove('screen-corrupted'), 150);

        if (this.state.corruptionLevel >= this.state.maxCorruption) {
            this._collapseSystem();
        }
    }

    _collapseSystem() {
        this.state.isBroken = true;
        this.state.glitchStrength = 0;
        
        // Final burst of shards
        this._emitDebris(160, this.textGroup.position, 5);

        // TRIGGER WHITE FLASH
        const flash = document.getElementById('white-flash');
        if (flash) {
            flash.style.transition = "none";
            flash.style.opacity = "1";
            
            setTimeout(() => {
                flash.style.transition = "opacity 2.0s ease-out";
                flash.style.opacity = "0";
            }, 50);
        }

        // Clean removal and text reveal behind the flash
        setTimeout(() => {
            if (this.textGroup) this.scene.remove(this.textGroup);
            
            const label = document.querySelector('.error-label');
            if (label) {
                label.innerText = "PAGE NOT FOUND";
                label.classList.add('is-broken');
            }
        }, 150);
    }

    _bindEvents() {
        window.addEventListener('resize', () => {
            this.camera.aspect = window.innerWidth / window.innerHeight;
            this.camera.updateProjectionMatrix();
            this.renderer.setSize(window.innerWidth, window.innerHeight);
            this._handleResponsiveScale();
        });

        window.addEventListener('mousemove', (e) => {
            this.state.targetMouse.x = (e.clientX / window.innerWidth) - 0.5;
            this.state.targetMouse.y = (e.clientY / window.innerHeight) - 0.5;

            if (this.state.isDragging && !this.state.isBroken) {
                this.state.userRotation += (e.movementX * 0.01);
                if (Math.random() > 0.9) this._manualGlitch();
            }
        });

        window.addEventListener('mousedown', () => {
            this.state.isDragging = true;
            this._manualGlitch();
        });

        window.addEventListener('mouseup', () => {
            this.state.isDragging = false;
        });

        window.addEventListener('touchstart', () => {
            this.state.isDragging = true;
            this._manualGlitch();
        });
        window.addEventListener('touchend', () => {
            this.state.isDragging = false;
        });
    }

    _handleResponsiveScale() {
        if (!this.textGroup) return;
        const aspect = window.innerWidth / window.innerHeight;
        let responsiveScale;

        if (aspect < 1) {
            const heightFactor = window.innerHeight / 900;
            responsiveScale = Math.min(window.innerWidth / 300, 1.2) * Math.min(heightFactor, 1);
            this.camera.fov = 60;
        } else {
            const heightFactor = Math.min(window.innerHeight / 600, 1);
            const baseScale = Math.min(window.innerWidth / 1100, 1.4);
            responsiveScale = Math.max(baseScale * heightFactor, 0.5);
            this.camera.fov = 50;
        }

        this.camera.updateProjectionMatrix();
        this.state.targetTextScale = responsiveScale;
    }

    _applySafeGlitch(t) {
        if (!this.textMesh || !this.textMat || this.state.isBroken) return;

        const autoTriggerChance = 0.985 - (this.state.corruptionLevel * 0.001);
        if (Math.random() > autoTriggerChance) {
            this.state.glitchStrength = 1.0 + (this.state.corruptionLevel * 0.05);
            document.body.classList.add('screen-corrupted');
            setTimeout(() => document.body.classList.remove('screen-corrupted'), 150);
        }

        this.state.glitchStrength *= 0.92;

        if (this.state.glitchStrength > 0.1) {
            const intensity = this.state.glitchStrength;
            const driftX = Math.sin(t * 20) * 0.1 * intensity;
            const driftY = Math.cos(t * 20) * 0.05 * intensity;

            this.textMesh.position.x = driftX;
            this.textMesh.position.y = driftY;

            const isPink = Math.sin(t * 5) > 0;
            const targetColor = isPink ? new THREE.Color(0xff00ff) : new THREE.Color(0x00ffff);
            this.textMat.color.lerp(targetColor, 0.2);

            this.hallSegments.forEach(seg => {
                seg.position.x = driftX * 0.8;
                if (seg.glitchLight) {
                    seg.glitchLight.color.lerp(targetColor, 0.1);
                    seg.glitchLight.intensity = 30 + (intensity * 40);
                }
            });
        } else {
            this.textMesh.position.x *= 0.8;
            this.textMesh.position.y *= 0.8;
            this.textMat.color.lerp(new THREE.Color(0xffffff), 0.1);

            this.hallSegments.forEach(seg => {
                seg.position.x *= 0.8;
                if (seg.glitchLight) seg.glitchLight.intensity *= 0.8;
            });
        }
    }

    _render() {
        requestAnimationFrame(() => this._render());
        const t = this.state.clock.getElapsedTime();

        this.state.mouse.x += (this.state.targetMouse.x - this.state.mouse.x) * 0.05;
        this.state.mouse.y += (this.state.targetMouse.y - this.state.mouse.y) * 0.05;

        // Particle Update
        for (let i = this.particles.length - 1; i >= 0; i--) {
            const p = this.particles[i];
            p.position.add(p.userData.velocity);
            p.userData.life -= 0.01;
            p.scale.set(p.userData.life, p.userData.life, p.userData.life);

            if (p.userData.life <= 0) {
                this.scene.remove(p);
                this.particles.splice(i, 1);
            }
        }

        if (this.state.ready) {
            this.state.introProgress += (1 - this.state.introProgress) * 0.02;

            this.camera.position.z = 40 - (this.state.introProgress * 25);
            this.scene.fog.near = this.state.introProgress * 20;
            this.scene.fog.far = 20 + (this.state.introProgress * 80);

            if (!this.state.targetTextScale) this._handleResponsiveScale();
            const s = this.state.introProgress * this.state.targetTextScale;
            this.textGroup.scale.set(s, s, s);

            this.state.speed = this.state.introProgress * this.state.targetSpeed;

            this._applySafeGlitch(t);
        }

        const totalHallLength = this.numSegments * this.segmentLength;
        this.hallSegments.forEach(segment => {
            segment.position.z += this.state.speed;
            if (segment.position.z > 40) {
                segment.position.z -= totalHallLength;
            }
        });

        if (this.state.ready && this.textGroup && !this.state.isBroken) {
            const autoRot = Math.sin(t * 0.4) * 0.1 + (this.state.mouse.x * 0.3);
            this.textGroup.rotation.y = autoRot + this.state.userRotation;
            this.textGroup.rotation.x = Math.cos(t * 0.4) * 0.05 + (this.state.mouse.y * 0.2);
            this.textGroup.position.y = Math.sin(t * 0.8) * 0.1;

            this.state.userRotation *= 0.98;
        }

        this.camera.position.x += (this.state.mouse.x * 2 - this.camera.position.x) * 0.04;
        this.camera.position.y += (-this.state.mouse.y * 1 - this.camera.position.y) * 0.04;
        this.camera.lookAt(0, 0, 0);

        this.renderer.render(this.scene, this.camera);
    }
}

document.addEventListener('DOMContentLoaded', () => new Core404());
