import { Component } from '@angular/core';
import { PortalFormComponent } from '../portal-form/portal-form.component';

@Component({
  selector: 'app-resident-feedback',
  standalone: true,
  imports: [PortalFormComponent],
  templateUrl: './resident-feedback.component.html',
  styleUrls: ['./resident-feedback.component.scss'],
})
export class ResidentFeedbackComponent {}
