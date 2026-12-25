import { Component } from '@angular/core';
import { PortalFormComponent } from '../portal-form/portal-form.component';

@Component({
  selector: 'app-billing-inquiry',
  standalone: true,
  imports: [PortalFormComponent],
  templateUrl: './billing-inquiry.component.html',
  styleUrls: ['./billing-inquiry.component.scss'],
})
export class BillingInquiryComponent {}
