/**
 * @fileoverview Revel Studios Core Engine
 * @author Revel Studios Dev Team
 * @version 1.0.4
 */

import * as THREE from 'three';
import { FontLoader } from 'three/addons/loaders/FontLoader.js';
import { TextGeometry } from 'three/addons/geometries/TextGeometry.js';

class Core {
    constructor() {
        this.dom = {
            canvas: document.getElementById('bg-canvas'),
            cursor: document.getElementById('custom-cursor'),
            menu: document.querySelectorAll('.menu-item')
        };

        this.state = {
            mouse: new THREE.Vector2(),
            targetMouse: new THREE.Vector2(),
            clock: new THREE.Clock(),
            ready: false
        };

        this._initEngine();
        this._buildStage();
        this._bindEvents();
        this._render();
    }

    _initEngine() {
        this.scene = new THREE.Scene();
        this.camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
        this.camera.position.z = 6;

        this.renderer = new THREE.WebGLRenderer({
            canvas: this.dom.canvas,
            powerPreference: "high-performance",
            antialias: true,
            alpha: true
        });
        
        this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
        this.renderer.setSize(window.innerWidth, window.innerHeight);
    }

    _buildStage() {
        // Ambient & Directional Lighting
        this.scene.add(new THREE.AmbientLight(0xffffff, 0.4));
        
        const p1 = new THREE.PointLight(0xffffff, 2);
        p1.position.set(5, 5, 5);
        this.scene.add(p1);

        const p2 = new THREE.PointLight(0xffffff, 1.5);
        p2.position.set(-5, -5, 10);
        this.scene.add(p2);

        // Particle System
        const geo = new THREE.BufferGeometry();
        const pts = new Float32Array(6000); // 2000 points
        for(let i=0; i<6000; i++) pts[i] = (Math.random() - 0.5) * 20;
        geo.setAttribute('position', new THREE.BufferAttribute(pts, 3));
        
        this.particles = new THREE.Points(geo, new THREE.PointsMaterial({
            size: 0.015,
            color: 0xffffff,
            transparent: true,
            opacity: 0.4,
            blending: THREE.AdditiveBlending
        }));
        this.scene.add(this.particles);

        // 3D Typography
        const loader = new FontLoader();
        loader.load('https://unpkg.com/three@0.160.0/examples/fonts/helvetiker_bold.typeface.json', (font) => {
            const textGeo = new TextGeometry('REVEL STUDIOS', {
                font: font,
                size: 0.65,
                height: 0.2,
                curveSegments: 16,
                bevelEnabled: true,
                bevelThickness: 0.03,
                bevelSize: 0.02
            });
            textGeo.center();

            this.text = new THREE.Mesh(textGeo, new THREE.MeshPhysicalMaterial({
                color: 0xffffff,
                metalness: 0.95,
                roughness: 0.05,
                reflectivity: 1,
                clearcoat: 1,
                emissive: 0xffffff,
                emissiveIntensity: 0.15
            }));
            
            this.text.position.y = 1.9;
            this.scene.add(this.text);
            this.state.ready = true;
        });
    }

    _bindEvents() {
        window.addEventListener('resize', () => {
            this.camera.aspect = window.innerWidth / window.innerHeight;
            this.camera.updateProjectionMatrix();
            this.renderer.setSize(window.innerWidth, window.innerHeight);
        });

        window.addEventListener('mousemove', (e) => {
            this.state.targetMouse.x = (e.clientX / window.innerWidth) - 0.5;
            this.state.targetMouse.y = (e.clientY / window.innerHeight) - 0.5;
            
            this.dom.cursor.style.left = `${e.clientX}px`;
            this.dom.cursor.style.top = `${e.clientY}px`;
        });

        this.dom.menu.forEach(el => {
            el.addEventListener('mouseenter', () => this.dom.cursor.classList.add('cursor-hover'));
            el.addEventListener('mouseleave', () => this.dom.cursor.classList.remove('cursor-hover'));
            el.addEventListener('click', () => alert('Requesting navigation segment...'));
        });
    }

    _render() {
        requestAnimationFrame(() => this._render());
        
        const t = this.state.clock.getElapsedTime();

        // Smooth Mouse Interpolation (Lerp)
        this.state.mouse.x += (this.state.targetMouse.x - this.state.mouse.x) * 0.08;
        this.state.mouse.y += (this.state.targetMouse.y - this.state.mouse.y) * 0.08;

        if (this.particles) {
            this.particles.rotation.y = t * 0.04;
            this.particles.rotation.x = t * 0.02;
        }

        if (this.state.ready && this.text) {
            this.text.rotation.y = Math.sin(t * 0.6) * 0.15 + (this.state.mouse.x * 0.4);
            this.text.rotation.x = Math.cos(t * 0.6) * 0.1 + (this.state.mouse.y * 0.3);
            this.text.position.y = 1.9 + Math.sin(t * 1.2) * 0.08;
        }

        this.camera.position.x += (this.state.mouse.x * 1.5 - this.camera.position.x) * 0.05;
        this.camera.position.y += (-this.state.mouse.y * 1.5 - this.camera.position.y) * 0.05;
        this.camera.lookAt(0, 0, 0);

        this.renderer.render(this.scene, this.camera);
    }
}

document.addEventListener('DOMContentLoaded', () => new Core());
