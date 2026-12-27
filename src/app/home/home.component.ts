import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { SupabaseService } from '../services/supabase.service';
import { DemoTourService } from '../services/demo-tour.service';
import { Router, RouterModule } from '@angular/router';

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [CommonModule, RouterModule],
  templateUrl: './home.component.html',
  styleUrls: ['./home.component.scss'],
})
export class HomeComponent implements OnInit {
  userEmail: string | null = null;
  ownerName: string | null = null;
  unitLabel: string | null = null;
  isAdmin = false;
  isLoggedIn = false;

  private supabaseService = inject(SupabaseService);
  private demoTour = inject(DemoTourService);
  private router = inject(Router);

  async ngOnInit() {
    try {
      const { data } = await this.supabaseService.getUser();
      if (data?.user) {
        this.isLoggedIn = true;
        this.userEmail = data.user.email || 'Owner';

        const { data: owner } = await this.supabaseService.client
          .from('owners')
          .select('owner_id, firstname, lastname, is_admin')
          .eq('uuid', data.user.id)
          .maybeSingle();

        if (owner) {
          this.isAdmin = !!owner.is_admin;
          const first = (owner.firstname || '').trim();
          this.ownerName = first || this.userEmail;

          const { data: unitRows } = await this.supabaseService.client
            .from('unit_owners')
            .select('unit')
            .eq('owner_id', owner.owner_id)
            .order('unit', { ascending: true });

          if (unitRows && unitRows.length === 1) {
            this.unitLabel = `Unit ${unitRows[0].unit}`;
          } else if (unitRows && unitRows.length > 1) {
            this.unitLabel = `${unitRows.length} Units`;
          }
        } else {
          this.isAdmin = await this.supabaseService.isAdmin();
        }
      }
    } catch {
      this.isLoggedIn = false;
    }
  }

  goToAccount() {
    this.router.navigate(['/units']);
  }

  goToLogin() {
    this.router.navigate(['/login']);
  }

  startDemoTour() {
    this.demoTour.start();
  }

  goToForm(path: string) {
    this.router.navigate([path]);
  }
}
