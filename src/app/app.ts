import { Component, signal, AfterViewInit, OnDestroy, Inject, PLATFORM_ID } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';

@Component({
  selector: 'app-root',
  templateUrl: './app.html',
  standalone: false,
  styleUrl: './app.css'
})
export class App implements AfterViewInit, OnDestroy {
  protected readonly title = signal('she-pioneers');
  
  // Navigation & Menu signals
  public readonly mobileMenuOpen = signal(false);
  public readonly scrolled = signal(false);
  public readonly activeSection = signal('home');

  public readonly navItems = [
    { id: 'about', label: 'About Us', mobileLabel: 'About Us' },
    { id: 'programs', label: 'Programs', mobileLabel: 'Our Programs' },
    { id: 'gallery', label: 'Gallery', mobileLabel: 'Gallery' },
    { id: 'impact', label: 'Impact', mobileLabel: 'Our Impact' },
    { id: 'sponsors', label: 'Sponsors', mobileLabel: 'Our Sponsors' },
    { id: 'team', label: 'Founders', mobileLabel: 'Our Founders' }
  ];

  // Donate nav item is rendered separately with special styling
  public readonly donateNav = { id: 'donate', label: 'Donate', mobileLabel: '💛 Donate Now' };

  // Stats Counters
  public readonly girlsSponsored = signal(0);
  public readonly skillsWorkshops = signal(0);
  public readonly mentorshipPairs = signal(0);
  public readonly livesTouchedCount = signal(0);
  
  private statsAnimated = false;
  private observers: IntersectionObserver[] = [];

  constructor(@Inject(PLATFORM_ID) private platformId: Object) {}

  ngAfterViewInit() {
    if (!isPlatformBrowser(this.platformId)) return;

    // Scroll listener for header shadow/solid background
    window.addEventListener('scroll', this.onScroll, { passive: true });
    
    // Setup scroll reveal and nav-highlighting observers
    setTimeout(() => {
      this.setupIntersectionObservers();
    }, 100);
  }

  ngOnDestroy() {
    if (isPlatformBrowser(this.platformId)) {
      window.removeEventListener('scroll', this.onScroll);
    }
    this.observers.forEach(obs => obs.disconnect());
  }

  private onScroll = () => {
    this.scrolled.set(window.scrollY > 50);
  };

  public toggleMobileMenu() {
    this.mobileMenuOpen.set(!this.mobileMenuOpen());
  }

  public scrollTo(sectionId: string, event?: Event) {
    if (event) {
      event.preventDefault();
    }
    const element = document.getElementById(sectionId);
    if (element) {
      const headerOffset = 80;
      const elementPosition = element.getBoundingClientRect().top;
      const offsetPosition = elementPosition + window.pageYOffset - headerOffset;

      window.scrollTo({
        top: offsetPosition,
        behavior: 'smooth'
      });
      
      this.mobileMenuOpen.set(false);
      this.activeSection.set(sectionId);
    }
  }

  private setupIntersectionObservers() {
    // 1. Reveal on Scroll Observer
    const revealCallback = (entries: IntersectionObserverEntry[]) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('revealed');
        }
      });
    };

    const revealObserver = new IntersectionObserver(revealCallback, {
      root: null,
      threshold: 0.05,
      rootMargin: '0px 0px -50px 0px'
    });

    const revealElements = document.querySelectorAll('.reveal-on-scroll');
    revealElements.forEach(el => revealObserver.observe(el));
    this.observers.push(revealObserver);

    // 2. Active Section & Stats Trigger Observer
    const sectionCallback = (entries: IntersectionObserverEntry[]) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          const id = entry.target.getAttribute('id');
          if (id) {
            this.activeSection.set(id);
            
            // Trigger count up if we enter the impact section
            if (id === 'impact' && !this.statsAnimated) {
              this.animateStats();
            }
          }
        }
      });
    };

    const sectionObserver = new IntersectionObserver(sectionCallback, {
      root: null,
      threshold: 0.3,
      rootMargin: '-80px 0px -30% 0px'
    });

    const sections = document.querySelectorAll('section[id], header[id]');
    sections.forEach(sec => sectionObserver.observe(sec));
    this.observers.push(sectionObserver);
  }

  private animateStats() {
    this.statsAnimated = true;
    
    this.animateValue(this.girlsSponsored, 0, 50, 1500);
    this.animateValue(this.skillsWorkshops, 0, 30, 1500);
    this.animateValue(this.mentorshipPairs, 0, 20, 1500);
    this.animateValue(this.livesTouchedCount, 0, 1000, 2000);
  }

  private animateValue(signalRef: any, start: number, end: number, duration: number) {
    const range = end - start;
    let current = start;
    const increment = end > start ? 1 : -1;
    const stepTime = Math.max(Math.floor(duration / Math.abs(range)), 15);
    
    const timer = setInterval(() => {
      if (range > 100) {
        current += Math.ceil(range / 40);
      } else {
        current += increment;
      }
      
      if ((increment > 0 && current >= end) || (increment < 0 && current <= end)) {
        signalRef.set(end);
        clearInterval(timer);
      } else {
        signalRef.set(current);
      }
    }, stepTime);
  }
}

