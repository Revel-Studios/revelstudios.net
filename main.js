/**
 * @fileoverview Revel Studios Core Engine | V12 Cinematic Reveal
 */

import * as THREE from 'three';
import { FontLoader } from 'three/addons/loaders/FontLoader.js';
import { TextGeometry } from 'three/addons/geometries/TextGeometry.js';

class Core {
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
            ready: false
        };

        this.hallSegments = [];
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

        // Start with thick fog for reveal
        this.scene.fog = new THREE.Fog(0x000000, 0, 20);

        this.camera = new THREE.PerspectiveCamera(50, window.innerWidth / window.innerHeight, 0.1, 1000);
        // Start camera far back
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

        // Floor (Symmetrical to Ceiling)
        const floor = new THREE.Mesh(new THREE.PlaneGeometry(hallWidth, this.segmentLength), floorMat);
        floor.rotation.x = -Math.PI / 2;
        floor.position.y = -hallHeight / 2; // Fixed to match ceiling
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
        this.textGroup.scale.set(0.001, 0.001, 0.001); // Start hidden

        const loader = new FontLoader();
        loader.load('https://unpkg.com/three@0.160.0/examples/fonts/helvetiker_bold.typeface.json', (font) => {
            const fontParams = { font: font, size: 0.9, height: 0.2, curveSegments: 24, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.02 };
            const textMat = new THREE.MeshBasicMaterial({ color: 0xffffff });

            const revelGeo = new TextGeometry('REVEL', fontParams);
            revelGeo.center();
            const revelMesh = new THREE.Mesh(revelGeo, textMat);
            revelMesh.position.y = 0.6;
            this.textGroup.add(revelMesh);

            const studiosGeo = new TextGeometry('STUDIOS', fontParams);
            studiosGeo.center();
            const studiosMesh = new THREE.Mesh(studiosGeo, textMat);
            studiosMesh.position.y = -0.6;
            this.textGroup.add(studiosMesh);

            this.scene.add(this.textGroup);
            this.state.ready = true;

            // Trigger UI entry
            setTimeout(() => {
                this.dom.app.classList.add('is-ready');
            }, 500);
        });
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
        });
    }

    _handleResponsiveScale() {
        if (!this.textGroup) return;

        const aspect = window.innerWidth / window.innerHeight;
        let responsiveScale;

        if (aspect < 1) {
            // Portrait/Mobile: Dynamic scale
            const heightFactor = window.innerHeight / 900;
            responsiveScale = Math.min(window.innerWidth / 300, 1.4) * Math.min(heightFactor, 1);
            this.camera.fov = 60; 
        } else {
            // Desktop/Landscape: Aggressive shrink for low height
            const heightFactor = Math.min(window.innerHeight / 600, 1);
            const baseScale = Math.min(window.innerWidth / 1100, 1.6);
            responsiveScale = Math.max(baseScale * heightFactor, 0.5);
            this.camera.fov = 50;
        }

        this.camera.updateProjectionMatrix();
        this.state.targetTextScale = responsiveScale;
    }

    _render() {
        requestAnimationFrame(() => this._render());
        const t = this.state.clock.getElapsedTime();

        this.state.mouse.x += (this.state.targetMouse.x - this.state.mouse.x) * 0.05;
        this.state.mouse.y += (this.state.targetMouse.y - this.state.mouse.y) * 0.05;

        // Cinematic Intro & Responsive Scaling
        if (this.state.ready) {
            this.state.introProgress += (1 - this.state.introProgress) * 0.02;

            this.camera.position.z = 40 - (this.state.introProgress * 25);
            this.scene.fog.near = this.state.introProgress * 20;
            this.scene.fog.far = 20 + (this.state.introProgress * 80);

            // Apply Responsive Scale with Intro multiplier
            if (!this.state.targetTextScale) this._handleResponsiveScale();
            const s = this.state.introProgress * this.state.targetTextScale;
            this.textGroup.scale.set(s, s, s);

            this.state.speed = this.state.introProgress * this.state.targetSpeed;
        }

        const totalHallLength = this.numSegments * this.segmentLength;
        this.hallSegments.forEach(segment => {
            segment.position.z += this.state.speed;
            if (segment.position.z > 40) {
                segment.position.z -= totalHallLength;
            }
        });

        if (this.state.ready && this.textGroup) {
            this.textGroup.rotation.y = Math.sin(t * 0.4) * 0.1 + (this.state.mouse.x * 0.3);
            this.textGroup.rotation.x = Math.cos(t * 0.4) * 0.05 + (this.state.mouse.y * 0.2);

            // Dynamic Vertical balance: Centers model based on aspect ratio
            const isPortrait = window.innerHeight > window.innerWidth;
            const mobileOffset = isPortrait ? 0.7 : 0;
            this.textGroup.position.y = Math.sin(t * 0.8) * 0.1 + mobileOffset;
        }

        this.camera.position.x += (this.state.mouse.x * 2 - this.camera.position.x) * 0.04;
        this.camera.position.y += (-this.state.mouse.y * 1 - this.camera.position.y) * 0.04;
        this.camera.lookAt(0, 0, 0); // Focus directly on the model's center

        this.renderer.render(this.scene, this.camera);
    }
}

document.addEventListener('DOMContentLoaded', () => new Core());
