import { Injectable, signal, computed, inject } from '@angular/core';
import { Router } from '@angular/router';

export interface DemoTourStep {
  id: string;
  route: string;
  title: string;
  body: string;
  tryHint: string;
  target?: string;
  icon: string;
}

export const DEMO_TOUR_STEPS: DemoTourStep[] = [
  {
    id: 'welcome',
    route: '/home',
    title: 'Welcome to the WST Owners Portal',
    body: 'Take a quick guided tour of what Westbury Square owners can do right from their phone. Note: this is an unofficial community preview—not yet the official Association site.',
    tryHint: 'Tap Next below to walk through each feature, or tap any card yourself.',
    target: 'home-quick-grid',
    icon: 'pi-home',
  },
  {
    id: 'my-unit',
    route: '/units',
    title: 'Manage Your Unit & Vehicles',
    body: 'This shows fictional sample Unit 101. Once active, owners sign in to view their own unit, update residents or tenants, and keep vehicle and parking info up to date.',
    tryHint: 'Try tapping "Add Resident (Demo)" or "Edit" on a vehicle above!',
    target: 'bottom-tab-account',
    icon: 'pi-car',
  },
  {
    id: 'work-order',
    route: '/management/forms/work-order',
    title: 'Submit Maintenance Work Orders',
    body: 'Need a roof, gate, or common-area repair? Your name and unit fill in automatically—just type a quick description and attach a photo straight from your phone camera.',
    tryHint: 'Try typing a test note, tapping Take Photo, or tapping "Try Submit"!',
    target: 'bottom-tab-report',
    icon: 'pi-wrench',
  },
  {
    id: 'all-forms',
    route: '/management/forms/violation-report',
    title: 'Violations, Feedback & More',
    body: 'Switch in one tap between all 6 owner forms: Work Orders, Violation Reports, Resident Feedback, Billing Inquiries, Crime Reports, and Architectural Requests.',
    tryHint: 'Swipe or tap the pill tabs near the top to preview any form.',
    target: 'forms-pill-tabs',
    icon: 'pi-exclamation-triangle',
  },
  {
    id: 'hoa-dues',
    route: '/management/hoa-dues',
    title: 'One-Tap HOA Dues Info',
    body: 'No more hunting for payment instructions or mistyping email addresses—tap once to copy the Association Zelle email and paste it right into your banking app.',
    tryHint: 'Try tapping "Copy Zelle Email" above!',
    target: 'dues-copy-btn',
    icon: 'pi-wallet',
  },
  {
    id: 'documents',
    route: '/governance/documents',
    title: 'Governing Docs, Board & News',
    body: 'Browse the Declaration, Bylaws by Article, Rules & Regulations, Board info, and Newsletters—all formatted to open smoothly fullscreen on both iPhone and Android.',
    tryHint: 'Tap any document above to expand it, or check the News tab anytime.',
    target: 'bottom-tab-hoa',
    icon: 'pi-file-pdf',
  },
  {
    id: 'whatsapp',
    route: '/whatsapp',
    title: 'Ready for Westbury Square!',
    body: 'That is the Owners Portal preview! Everything is built and ready for the Association to adopt once a new Board is elected. Join our WST WhatsApp Group to stay informed!',
    tryHint: 'Tap "Join on this phone" above or share the QR code with a neighbor.',
    target: 'whatsapp-join-btn',
    icon: 'pi-comments',
  },
];

@Injectable({
  providedIn: 'root',
})
export class DemoTourService {
  private router = inject(Router);
  private highlightTimer: ReturnType<typeof setTimeout> | null = null;
  private highlightedEl: Element | null = null;

  readonly steps = DEMO_TOUR_STEPS;
  readonly active = signal(false);
  readonly collapsed = signal(false);
  readonly stepIndex = signal(0);

  readonly currentStep = computed(() => this.steps[this.stepIndex()] ?? this.steps[0]);
  readonly totalSteps = this.steps.length;
  readonly isFirst = computed(() => this.stepIndex() === 0);
  readonly isLast = computed(() => this.stepIndex() === this.steps.length - 1);
  readonly progressPercent = computed(() => Math.round(((this.stepIndex() + 1) / this.steps.length) * 100));

  async start(startIndex = 0) {
    const safeIdx = Math.max(0, Math.min(startIndex, this.steps.length - 1));
    this.active.set(true);
    this.collapsed.set(false);
    await this.goToStep(safeIdx);
  }

  async next() {
    if (this.isLast()) {
      this.finish();
      return;
    }
    await this.goToStep(this.stepIndex() + 1);
  }

  async previous() {
    if (this.isFirst()) return;
    await this.goToStep(this.stepIndex() - 1);
  }

  async restart() {
    this.collapsed.set(false);
    await this.goToStep(0);
  }

  toggleCollapse() {
    this.collapsed.update((v) => !v);
  }

  close() {
    this.clearHighlight();
    this.active.set(false);
    this.collapsed.set(false);
  }

  finish() {
    this.close();
    this.router.navigate(['/home']);
  }

  private async goToStep(index: number) {
    this.stepIndex.set(index);
    const step = this.steps[index];
    this.clearHighlight();

    await this.router.navigateByUrl(step.route);
    window.scrollTo({ top: 0, behavior: 'smooth' });

    if (step.target) {
      this.scheduleHighlight(step.target);
    }
  }

  private scheduleHighlight(targetId: string, attempt = 0) {
    if (this.highlightTimer) {
      clearTimeout(this.highlightTimer);
      this.highlightTimer = null;
    }

    this.highlightTimer = setTimeout(() => {
      const el = document.querySelector(`[data-tour="${targetId}"]`);
      if (el) {
        this.highlightedEl = el;
        el.classList.add('wst-tour-spotlight');
        // Scroll non-fixed elements smoothly into view so they aren't hidden by the coach card
        const isBottomNav = targetId.startsWith('bottom-tab-');
        if (!isBottomNav) {
          el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
      } else if (attempt < 6) {
        // Lazy-loaded routes (forms/governance) may take a tick to mount
        this.scheduleHighlight(targetId, attempt + 1);
      }
    }, attempt === 0 ? 180 : 120);
  }

  private clearHighlight() {
    if (this.highlightTimer) {
      clearTimeout(this.highlightTimer);
      this.highlightTimer = null;
    }
    if (this.highlightedEl) {
      this.highlightedEl.classList.remove('wst-tour-spotlight');
      this.highlightedEl = null;
    }
  }
}
