document.addEventListener('DOMContentLoaded', () => {
    // Navbar scroll effect
    const navbar = document.querySelector('.navbar');
    
    window.addEventListener('scroll', () => {
        if (window.scrollY > 50) {
            navbar.classList.add('scrolled');
        } else {
            navbar.classList.remove('scrolled');
        }
    });

    // Intersection Observer for scroll animations
    const observerOptions = {
        root: null,
        rootMargin: '0px',
        threshold: 0.15
    };

    const observer = new IntersectionObserver((entries, observer) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('visible');
                // Don't unobserve to allow repeat animation or unobserve if one-time is preferred
                observer.unobserve(entry.target);
            }
        });
    }, observerOptions);

    // Add animation classes to elements
    const elementsToAnimate = [
        ...document.querySelectorAll('.feature-card'),
        ...document.querySelectorAll('.step'),
        ...document.querySelectorAll('.benefits-list li'),
        document.querySelector('.hero-content'),
        document.querySelector('.hero-visual'),
        document.querySelector('.section-header'),
        ...document.querySelectorAll('.footer-content'),
        ...document.querySelectorAll('.footer-bottom')
    ];

    elementsToAnimate.forEach((el, index) => {
        if(el) {
            el.classList.add('fade-in-up');
            // Stagger animation delays for grid items
            if (el.classList.contains('feature-card') || el.classList.contains('step') || el.tagName === 'LI') {
                el.style.transitionDelay = `${index % 4 * 0.1}s`;
            }
            observer.observe(el);
        }
    });

    // Smooth scroll for anchor links
    document.querySelectorAll('a[href^="#"]').forEach(anchor => {
        anchor.addEventListener('click', function(e) {
            e.preventDefault();
            const targetId = this.getAttribute('href');
            if (targetId === '#') return;
            
            const targetElement = document.querySelector(targetId);
            if (targetElement) {
                targetElement.scrollIntoView({
                    behavior: 'smooth',
                    block: 'start'
                });
            }
        });
    });
});
