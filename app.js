/* ==========================================================================
   Sanyog Rubber Moulding Pvt. Ltd. - Core Application UI Logic
   ========================================================================== */

document.addEventListener('DOMContentLoaded', () => {

    // --- 1. Sticky Navigation & Scroll Spy ---
    const header = document.getElementById('main-header');
    const sections = document.querySelectorAll('section');
    const navLinks = document.querySelectorAll('.nav-link');

    // Sticky header shrink on scroll
    window.addEventListener('scroll', () => {
        if (window.scrollY > 50) {
            header.classList.add('scrolled');
        } else {
            header.classList.remove('scrolled');
        }
        highlightNavLink();
    });

    // Highlight navigation link matching active section
    function highlightNavLink() {
        let scrollPosition = window.scrollY + 100; // Offset for header height

        sections.forEach(section => {
            const sectionTop = section.offsetTop;
            const sectionHeight = section.offsetHeight;
            const sectionId = section.getAttribute('id');

            if (scrollPosition >= sectionTop && scrollPosition < sectionTop + sectionHeight) {
                navLinks.forEach(link => {
                    link.classList.remove('active');
                    if (link.getAttribute('href') === `#${sectionId}`) {
                        link.classList.add('active');
                    }
                });
            }
        });
    }

    // --- 2. Mobile Drawer Navigation ---
    const mobileNavToggle = document.getElementById('mobile-nav-toggle');
    const navMenu = document.getElementById('nav-menu');

    if (mobileNavToggle && navMenu) {
        mobileNavToggle.addEventListener('click', () => {
            // Toggle hamburger animation
            mobileNavToggle.classList.toggle('active');
            const bars = mobileNavToggle.querySelectorAll('.bar');
            if (mobileNavToggle.classList.contains('active')) {
                bars[0].style.transform = 'rotate(-45deg) translate(-5px, 6px)';
                bars[1].style.opacity = '0';
                bars[2].style.transform = 'rotate(45deg) translate(-5px, -6px)';
            } else {
                bars[0].style.transform = 'none';
                bars[1].style.opacity = '1';
                bars[2].style.transform = 'none';
            }
            // Toggle menu slide-in
            navMenu.classList.toggle('active');
        });

        // Close menu when clicking navigation links
        navLinks.forEach(link => {
            link.addEventListener('click', () => {
                navMenu.classList.remove('active');
                mobileNavToggle.classList.remove('active');
                mobileNavToggle.querySelectorAll('.bar').forEach(bar => bar.style.transform = 'none');
                mobileNavToggle.querySelectorAll('.bar')[1].style.opacity = '1';
            });
        });
    }


    // --- 3. Product inquiry pre-filling ---
    const inquiryButtons = document.querySelectorAll('.btn-card-cta');
    const footerProductLinks = document.querySelectorAll('.footer-product-link');
    const selectProductDropdown = document.getElementById('form-product');
    const selectMaterialDropdown = document.getElementById('form-material');
    const textInquiryMessage = document.getElementById('form-message');

    function prefillProductInquiry(productCode) {
        if (!selectProductDropdown) return;

        // Map product codes
        let selectValue = '';
        let initialMessage = '';
        let preferredMaterial = '';

        switch (productCode) {
            case 'bush':
                selectValue = 'bushes';
                preferredMaterial = 'SB65';
                initialMessage = 'We are interested in rubber suspension bushes. Please provide catalog dimensional sheets and fatigue testing parameters for compounding profile SB65.';
                break;
            case 'mount':
                selectValue = 'mounts';
                preferredMaterial = 'HH80';
                initialMessage = 'Inquiry regarding heavy-duty rubber vibration mounts. Please state static shear loading limits and compliance standards for compound HH80.';
                break;
            case 'seal':
                selectValue = 'seals';
                preferredMaterial = 'HH70';
                initialMessage = 'Requesting catalog size ranges for custom hydraulic lip seals and high-temperature O-rings in HH70 or CRP4360 compound options.';
                break;
            case 'custom':
                selectValue = 'custom';
                preferredMaterial = '';
                initialMessage = 'We need custom elastomeric bellows molded to engineering CAD drawings. Please provide contact details for our design files transmission.';
                break;
        }

        selectProductDropdown.value = selectValue;
        
        if (selectMaterialDropdown) {
            selectMaterialDropdown.value = preferredMaterial;
        }

        if (textInquiryMessage) {
            textInquiryMessage.value = initialMessage;
            textInquiryMessage.focus();
        }
    }

    // Listen on product card CTA buttons
    inquiryButtons.forEach(btn => {
        btn.addEventListener('click', (e) => {
            const productCard = e.currentTarget.closest('.product-card');
            if (productCard) {
                const productCode = productCard.getAttribute('data-product');
                prefillProductInquiry(productCode);
            }
        });
    });

    // Listen on footer links
    footerProductLinks.forEach(link => {
        link.addEventListener('click', (e) => {
            const targetCode = e.currentTarget.getAttribute('data-target');
            prefillProductInquiry(targetCode);
        });
    });


    // --- 4. Interactive Manufacturing Timeline & Three.js Hook ---
    const timelineSteps = document.querySelectorAll('.timeline-step');
    const processStageTitle = document.getElementById('process-stage-title');
    const processStageDesc = document.getElementById('process-stage-desc');

    const STAGE_CONTENT = [
        {
            title: "Raw Material Procurement",
            desc: "Ingesting verified natural and synthetic elastomer polymers from certified feedstocks, backed by hardness and moisture laboratory scan checks."
        },
        {
            title: "Rubber Compounding",
            desc: "Blending raw elastomer bases with vulcanizing elements, reinforcing carbon black fillers, and anti-degradants inside heated Banbury mixing chambers."
        },
        {
            title: "Molding",
            desc: "Compression presses operating at high pressures (150-200 bar) and temperatures (140°C-170°C) to shape and cross-link molecular elastomer chains."
        },
        {
            title: "Finishing (Deflashing)",
            desc: "Trimming secondary flash lines using rotating mechanical trimmers, precision circular blades, or cryogenic media tumbling machines."
        },
        {
            title: "Quality Inspection",
            desc: "Reviewing dimensional profile consistency with digital calipers and checking hardness values against customer durometer tolerances."
        },
        {
            title: "Packaging & Dispatch",
            desc: "Securing finished components in anti-static polybags inside labeled cartons, with invoice and online e-way bills prepared for shipment."
        }
    ];

    timelineSteps.forEach(step => {
        step.addEventListener('click', (e) => {
            const clickedStep = e.currentTarget;
            const stepIndex = parseInt(clickedStep.getAttribute('data-step'));

            // Remove active state
            timelineSteps.forEach(s => s.classList.remove('active'));
            clickedStep.classList.add('active');

            // Update Text content
            if (processStageTitle && processStageDesc) {
                processStageTitle.textContent = STAGE_CONTENT[stepIndex].title;
                processStageDesc.textContent = STAGE_CONTENT[stepIndex].desc;
            }

            // Update 3D Canvas
            if (App3D.process) {
                App3D.process.switchStage(stepIndex);
            }
        });
    });


    // --- 5. Infrastructure Facility Showcase Tabs ---
    const infraThumbs = document.querySelectorAll('.infra-gallery-thumbs .thumb');
    const galleryTitle = document.querySelector('.gallery-info h3');
    const galleryDesc = document.querySelector('.gallery-info p');
    const galleryIcon = document.querySelector('.gallery-main-icon');

    const INFRA_SLIDES = [
        {
            title: "Sanyog Production Floor",
            desc: "Equipped with heavy-tonnage hydraulic compression presses, internal mixers, preheating tables, and compound storage racks.",
            iconClass: "fas fa-compress-arrows-alt"
        },
        {
            title: "Testing & Inspection Lab",
            desc: "Featuring Shore A durometer gauges, electronic digital calipers, and sample vulcanization ovens for material checks.",
            iconClass: "fas fa-gauge-high"
        },
        {
            title: "Dispatch & Logistics Dock",
            desc: "Optimized packaging and loading bay facilitating fast transit. Dispatching 2 to 3 shipments daily with Tally Prime and Kanban support.",
            iconClass: "fas fa-truck-ramp-box"
        }
    ];

    infraThumbs.forEach((thumb, index) => {
        thumb.addEventListener('click', () => {
            infraThumbs.forEach(t => t.classList.remove('active'));
            thumb.classList.add('active');

            // Update Main placeholder
            if (galleryTitle && galleryDesc && galleryIcon) {
                galleryTitle.textContent = INFRA_SLIDES[index].title;
                galleryDesc.textContent = INFRA_SLIDES[index].desc;
                
                // Switch icon
                galleryIcon.className = `${INFRA_SLIDES[index].iconClass} gallery-main-icon`;
            }
        });
    });


    // --- 6. Form Submission Handling (Mock B2B Server Request) ---
    const b2bForm = document.getElementById('b2b-quote-form');
    const submitBtn = document.getElementById('form-submit-btn');
    const feedbackMsg = document.getElementById('form-feedback-message');

    if (b2bForm) {
        b2bForm.addEventListener('submit', (e) => {
            e.preventDefault();

            // Simple validation
            const name = document.getElementById('form-name').value;
            const company = document.getElementById('form-company').value;
            const email = document.getElementById('form-email').value;
            const product = document.getElementById('form-product').value;
            const message = document.getElementById('form-message').value;

            if (!name || !company || !email || !product || !message) {
                showFeedback("Please fill out all required fields.", "error");
                return;
            }

            // Loading state
            submitBtn.disabled = true;
            submitBtn.innerHTML = 'Sending Quote Request... <i class="fas fa-spinner fa-spin"></i>';
            feedbackMsg.style.display = 'none';

            // Simulate server network latency
            setTimeout(() => {
                const referenceId = "SY-" + Math.floor(100000 + Math.random() * 900000);
                showFeedback(`Thank you, ${name}! Your quote request for ${company} is received. Reference ID: ${referenceId}. Our sales office will reach you in 24 hours.`, "success");
                
                // Clear Form
                b2bForm.reset();

                // Re-enable button
                submitBtn.disabled = false;
                submitBtn.innerHTML = 'Submit Quote Request <i class="fas fa-paper-plane"></i>';
            }, 1800);
        });
    }

    function showFeedback(text, status) {
        if (!feedbackMsg) return;
        feedbackMsg.textContent = text;
        feedbackMsg.className = `form-feedback ${status}`;
        feedbackMsg.style.display = 'block';

        // Auto scroll to feedback message inside contact panel
        feedbackMsg.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }

    // --- 7. Scroll-Reveal Animations ---
    const revealElements = document.querySelectorAll(
        '.feature-box, .wcu-card, .product-card, .timeline-step, .spec-card, .quality-step-card, .vision-mission-card, .about-feature-showcase, .about-text-content, .section-header, .ops-tech-card, .infra-gallery-panel, .supply-chain-banner, .contact-info-panel, .contact-form-panel'
    );

    revealElements.forEach(el => el.classList.add('reveal'));

    const revealObserver = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('visible');
                revealObserver.unobserve(entry.target);
            }
        });
    }, { threshold: 0.08, rootMargin: '0px 0px -50px 0px' });

    revealElements.forEach(el => revealObserver.observe(el));

    // Stagger children in grids
    const grids = document.querySelectorAll('.wcu-grid, .products-grid, .quality-grid, .infra-specs-grid');
    grids.forEach(grid => {
        const children = grid.querySelectorAll('.reveal');
        children.forEach((child, i) => {
            child.style.transitionDelay = `${i * 0.08}s`;
        });
    });

    // --- 8. Hero Particle Background ---
    (function initParticles() {
        const canvas = document.createElement('canvas');
        canvas.style.cssText = 'position:absolute;top:0;left:0;width:100%;height:100%;pointer-events:none;z-index:1;opacity:0.5;';
        const heroSection = document.querySelector('.hero-section');
        if (!heroSection) return;
        heroSection.appendChild(canvas);

        const ctx = canvas.getContext('2d');
        let W, H, particles = [], rafId;
        const COUNT = 55;

        function resize() {
            W = canvas.width  = heroSection.offsetWidth;
            H = canvas.height = heroSection.offsetHeight;
        }
        resize();
        window.addEventListener('resize', resize);

        for (let i = 0; i < COUNT; i++) {
            particles.push({
                x: Math.random() * W,
                y: Math.random() * H,
                r: 1 + Math.random() * 1.5,
                vx: (Math.random() - 0.5) * 0.3,
                vy: -0.15 - Math.random() * 0.25,
                alpha: 0.15 + Math.random() * 0.35,
                maxAlpha: 0.15 + Math.random() * 0.35
            });
        }

        const CONNECT_DIST = 130;

        function drawParticles() {
            ctx.clearRect(0, 0, W, H);

            // Draw connections
            for (let i = 0; i < particles.length; i++) {
                for (let j = i + 1; j < particles.length; j++) {
                    const dx = particles[i].x - particles[j].x;
                    const dy = particles[i].y - particles[j].y;
                    const dist = Math.sqrt(dx*dx + dy*dy);
                    if (dist < CONNECT_DIST) {
                        const lineAlpha = (1 - dist / CONNECT_DIST) * 0.12;
                        ctx.strokeStyle = `rgba(255,107,0,${lineAlpha})`;
                        ctx.lineWidth = 0.5;
                        ctx.beginPath();
                        ctx.moveTo(particles[i].x, particles[i].y);
                        ctx.lineTo(particles[j].x, particles[j].y);
                        ctx.stroke();
                    }
                }
            }

            // Draw dots
            particles.forEach(p => {
                ctx.beginPath();
                ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
                ctx.fillStyle = `rgba(255,107,0,${p.alpha})`;
                ctx.fill();

                p.x += p.vx;
                p.y += p.vy;

                if (p.y < -5) { p.y = H + 5; p.x = Math.random() * W; }
                if (p.x < -5) { p.x = W + 5; }
                if (p.x > W + 5) { p.x = -5; }
            });

            rafId = requestAnimationFrame(drawParticles);
        }

        drawParticles();
    })();

    // --- 9. 3D Tilt Cards (Subtle Perspective Tilt) ---
    const tiltCards = document.querySelectorAll('.wcu-card, .product-card');

    tiltCards.forEach(card => {
        card.addEventListener('mousemove', (e) => {
            const rect = card.getBoundingClientRect();
            const x = e.clientX - rect.left;
            const y = e.clientY - rect.top;
            const cx = rect.width / 2;
            const cy = rect.height / 2;
            const rotX = ((y - cy) / cy) * -5;
            const rotY = ((x - cx) / cx) * 5;
            card.style.transform = `perspective(800px) rotateX(${rotX}deg) rotateY(${rotY}deg) translateY(-6px)`;
        });

        card.addEventListener('mouseleave', () => {
            card.style.transform = '';
            card.style.transition = 'transform 0.5s cubic-bezier(0.16, 1, 0.3, 1)';
            setTimeout(() => card.style.transition = '', 500);
        });
    });

    // --- 10. Smooth counter animation for hero stats ---
    function animateCounter(el, target, suffix = '') {
        const isDecimal = target !== Math.floor(target);
        const start = 0;
        const duration = 1800;
        const startTime = performance.now();

        function update(now) {
            const elapsed = now - startTime;
            const progress = Math.min(elapsed / duration, 1);
            // Ease-out cubic
            const eased = 1 - Math.pow(1 - progress, 3);
            const value = start + (target - start) * eased;
            el.textContent = (isDecimal ? value.toFixed(1) : Math.floor(value)).toLocaleString() + suffix;
            if (progress < 1) requestAnimationFrame(update);
        }

        requestAnimationFrame(update);
    }

    const statObserver = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (!entry.isIntersecting) return;
            const el = entry.target;
            const raw = el.dataset.target;
            if (!raw) return;
            const suffix = el.dataset.suffix || '';
            animateCounter(el, parseFloat(raw), suffix);
            statObserver.unobserve(el);
        });
    }, { threshold: 0.5 });

    document.querySelectorAll('.stat-number').forEach(el => {
        statObserver.observe(el);
    });
});
