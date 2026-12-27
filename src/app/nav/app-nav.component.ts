import { Component, OnInit, OnDestroy, ChangeDetectorRef, inject } from '@angular/core';
import { Router, RouterModule, NavigationEnd, RouterOutlet } from '@angular/router';
import { SupabaseService } from '../services/supabase.service';
import { DemoTourService } from '../services/demo-tour.service';
import { DemoTourOverlayComponent } from '../shared/demo-tour-overlay/demo-tour-overlay.component';
import { DrawerModule } from 'primeng/drawer';
import { RippleModule } from 'primeng/ripple';
import { ToastModule } from 'primeng/toast';
import { filter } from 'rxjs/operators';
import { Subscription } from 'rxjs';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-app-nav',
  standalone: true,
  imports: [RouterModule, DrawerModule, RippleModule, ToastModule, CommonModule, RouterOutlet, DemoTourOverlayComponent],
  templateUrl: './app-nav.component.html',
  styleUrls: ['./app-nav.component.scss'],
})
export class AppNavComponent implements OnInit, OnDestroy {
  visible = false;
  expandedSubmenus: { [key: string]: boolean } = {};
  showBackButton = false;
  isLoggedIn = false;
  isAdmin = false;
  userEmail: string | null = null;
  currentPath = '/home';
  demoTour = inject(DemoTourService);

  private cachedAdminUserId: string | null = null;
  private routerSub: Subscription | null = null;

  constructor(
    private supabaseService: SupabaseService,
    private router: Router,
    private cdr: ChangeDetectorRef
  ) {}

  async ngOnInit() {
    await this.refreshAuth();
    this.updateRouteState(this.router.url);

    this.routerSub = this.router.events
      .pipe(filter((event): event is NavigationEnd => event instanceof NavigationEnd))
      .subscribe(async (event: NavigationEnd) => {
        await this.refreshAuth();
        this.updateRouteState(event.urlAfterRedirects);
        this.cdr.detectChanges();
      });
  }

  ngOnDestroy() {
    this.routerSub?.unsubscribe();
  }

  private async refreshAuth() {
    try {
      const { data } = await this.supabaseService.getUser();
      const user = data?.user;
      this.isLoggedIn = !!user;
      this.userEmail = user?.email ?? null;

      if (user) {
        if (this.cachedAdminUserId !== user.id) {
          this.isAdmin = await this.supabaseService.isAdmin();
          this.cachedAdminUserId = user.id;
        }
      } else {
        this.isAdmin = false;
        this.cachedAdminUserId = null;
      }
    } catch {
      this.isLoggedIn = false;
      this.isAdmin = false;
      this.userEmail = null;
      this.cachedAdminUserId = null;
    }
  }

  private updateRouteState(url: string) {
    const [rawPath, query = ''] = url.split('?');
    this.currentPath = rawPath || '/home';
    const hasUnitQuery = new URLSearchParams(query).has('unit');

    this.showBackButton =
      this.currentPath.startsWith('/admin/') ||
      this.currentPath.startsWith('/edit-owner') ||
      this.currentPath.startsWith('/edit-resident') ||
      this.currentPath.startsWith('/edit-vehicle') ||
      this.currentPath.startsWith('/add-resident') ||
      this.currentPath.startsWith('/add-vehicle') ||
      (this.currentPath.startsWith('/units') && this.isAdmin && hasUnitQuery);
  }

  async goBack() {
    const [path, query = ''] = this.router.url.split('?');
    const unit = new URLSearchParams(query).get('unit');
    const onEdit =
      path.startsWith('/edit-') ||
      path.startsWith('/add-resident') ||
      path.startsWith('/add-vehicle');

    if (onEdit) {
      const admin = this.isAdmin || (await this.supabaseService.isAdmin());
      this.router.navigate(
        [admin ? '/admin/unit-search' : '/units'],
        unit && admin ? { queryParams: { unit } } : {}
      );
      return;
    }

    if (path.startsWith('/units') && this.isAdmin) {
      this.router.navigate(['/admin/unit-search']);
      return;
    }

    if (path.startsWith('/admin/')) {
      this.router.navigate(['/admin']);
      return;
    }

    this.router.navigate(['/home']);
  }

  goToAccount() {
    this.visible = false;
    this.router.navigate(['/units']);
  }

  goToLogin() {
    this.visible = false;
    this.router.navigate(['/login']);
  }

  startDemoTour() {
    this.visible = false;
    this.demoTour.start();
  }

  goToReports() {
    this.visible = false;
    this.router.navigate(['/management/forms/work-order']);
  }

  async logout() {
    try {
      this.visible = false;
      await this.supabaseService.signOut();
      this.isLoggedIn = false;
      this.isAdmin = false;
      this.userEmail = null;
      this.cachedAdminUserId = null;
      this.router.navigate(['/home']);
    } catch (error) {
      console.error('Logout failed:', (error as Error).message);
    }
  }

  toggleDrawer() {
    this.visible = !this.visible;
  }

  toggleSubmenu(key: string) {
    this.expandedSubmenus[key] = !this.expandedSubmenus[key];
  }

  isTabActive(tab: 'home' | 'report' | 'news' | 'hoa' | 'account'): boolean {
    const p = this.currentPath;
    switch (tab) {
      case 'home':
        return p === '/' || p === '/home' || p === '/whatsapp';
      case 'report':
        return p.startsWith('/management/forms');
      case 'news':
        return p.startsWith('/news');
      case 'hoa':
        return p.startsWith('/governance') || (p.startsWith('/management') && !p.startsWith('/management/forms'));
      case 'account':
        return (
          p.startsWith('/units') ||
          p.startsWith('/login') ||
          p.startsWith('/password-reset') ||
          p.startsWith('/edit-') ||
          p.startsWith('/add-') ||
          p.startsWith('/admin')
        );
    }
  }
}
