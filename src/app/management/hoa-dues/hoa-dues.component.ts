import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { CardModule } from 'primeng/card';
import { MessageService } from 'primeng/api';

@Component({
  selector: 'app-hoa-dues',
  standalone: true,
  imports: [CommonModule, CardModule],
  templateUrl: './hoa-dues.component.html',
  styleUrls: ['./hoa-dues.component.scss'],
})
export class HoaDuesComponent {
  readonly zelleEmail = 'westburysquaretx@gmail.com';
  copied = false;

  private messageService = inject(MessageService);

  async copyZelleEmail() {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(this.zelleEmail);
      } else {
        const el = document.createElement('textarea');
        el.value = this.zelleEmail;
        el.setAttribute('readonly', '');
        el.style.position = 'fixed';
        el.style.opacity = '0';
        document.body.appendChild(el);
        el.select();
        document.execCommand('copy');
        document.body.removeChild(el);
      }

      this.copied = true;
      this.messageService.add({
        severity: 'success',
        summary: 'Copied',
        detail: 'Zelle email copied—paste it into your banking app.',
      });
      setTimeout(() => {
        this.copied = false;
      }, 2500);
    } catch {
      this.messageService.add({
        severity: 'warn',
        summary: 'Copy Manually',
        detail: `Please copy ${this.zelleEmail} manually.`,
      });
    }
  }
}
