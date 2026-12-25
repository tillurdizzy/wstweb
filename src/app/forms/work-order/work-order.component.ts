import { Component } from '@angular/core';
import { PortalFormComponent } from '../portal-form/portal-form.component';

@Component({
  selector: 'app-work-order',
  standalone: true,
  imports: [PortalFormComponent],
  templateUrl: './work-order.component.html',
  styleUrls: ['./work-order.component.scss'],
})
export class WorkOrderComponent {}
