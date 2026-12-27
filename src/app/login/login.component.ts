import { Component } from '@angular/core';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { SupabaseService } from '../services/supabase.service';
import { DemoTourService } from '../services/demo-tour.service';
import { CommonModule } from '@angular/common';
import { InputTextModule } from 'primeng/inputtext';
import { ButtonModule } from 'primeng/button';
import { PasswordModule } from 'primeng/password';
import { MessageService } from 'primeng/api';

const TEMP_PASSWORD = '123456';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    RouterModule,
    InputTextModule,
    ButtonModule,
    PasswordModule,
  ],
  templateUrl: './login.component.html',
  styleUrls: ['./login.component.scss'],
})
export class LoginComponent {
  loginForm: FormGroup;
  loading = false;
  resetting = false;

  constructor(
    private fb: FormBuilder,
    private supabaseService: SupabaseService,
    private demoTour: DemoTourService,
    private router: Router,
    private route: ActivatedRoute,
    private messageService: MessageService
  ) {
    this.loginForm = this.fb.group({
      email: ['', [Validators.required, Validators.email]],
      password: ['', [Validators.required]],
    });
  }

  async onSubmit() {
    if (this.loginForm.invalid || this.loading) {
      this.loginForm.markAllAsTouched();
      return;
    }

    this.loading = true;
    const email = (this.loginForm.value.email || '').trim();
    const password = this.loginForm.value.password || '';

    if (!this.supabaseService.isAllowedLoginEmail(email)) {
      this.loading = false;
      this.messageService.add({
        severity: 'info',
        summary: 'Preview Mode',
        detail: 'Owner logins are not open yet. Starting the interactive guided demo for you!',
      });
      this.demoTour.start();
      return;
    }

    try {
      const { data, error, demoOnly } = await this.supabaseService.signInWithPassword({ email, password });
      this.loading = false;
      if (demoOnly) {
        this.messageService.add({
          severity: 'info',
          summary: 'Preview Mode',
          detail: 'Owner logins are not open yet. Starting the interactive guided demo for you!',
        });
        this.demoTour.start();
        return;
      }
      if (error) {
        this.messageService.add({
          severity: 'error',
          summary: 'Sign In Failed',
          detail: error.message ?? 'Invalid email or password.',
        });
      } else if (data.user) {
        if (password === TEMP_PASSWORD) {
          this.router.navigate(['/password-reset'], { queryParams: { force: '1' } });
        } else {
          const returnUrl = this.route.snapshot.queryParamMap.get('returnUrl');
          if (returnUrl && returnUrl.startsWith('/')) {
            this.router.navigateByUrl(returnUrl);
          } else {
            const admin = await this.supabaseService.isAdmin();
            this.router.navigate([admin ? '/admin' : '/units']);
          }
        }
      }
    } catch (error) {
      this.loading = false;
      this.messageService.add({
        severity: 'error',
        summary: 'Sign In Failed',
        detail: (error as Error).message ?? 'Unable to sign in right now.',
      });
    }
  }

  async resetPassword() {
    const emailControl = this.loginForm.get('email');
    emailControl?.markAsTouched();
    const email = (emailControl?.value || '').trim();

    if (!email || emailControl?.hasError('email')) {
      this.messageService.add({
        severity: 'warn',
        summary: 'Enter Your Email',
        detail: 'Enter a valid email address above, then tap Forgot / Reset Password.',
      });
      return;
    }

    if (!this.supabaseService.isAllowedLoginEmail(email)) {
      this.messageService.add({
        severity: 'info',
        summary: 'Preview Mode',
        detail: 'Owner logins are not open yet. You can explore the full portal in Demo Preview without signing in.',
      });
      return;
    }

    this.resetting = true;
    try {
      const { error } = await this.supabaseService.resetPasswordForEmail(email);
      if (error) {
        this.messageService.add({
          severity: 'error',
          summary: 'Reset Failed',
          detail: error.message ?? 'Could not send reset email.',
        });
      } else {
        this.messageService.add({
          severity: 'success',
          summary: 'Check Your Email',
          detail: 'We sent a password reset link to your email address.',
        });
      }
    } catch (error) {
      this.messageService.add({
        severity: 'error',
        summary: 'Reset Failed',
        detail: (error as Error).message ?? 'Could not send reset email.',
      });
    } finally {
      this.resetting = false;
    }
  }

  startDemoTour() {
    this.demoTour.start();
  }
}
