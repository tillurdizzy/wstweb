import { Component } from '@angular/core';
import { PortalFormComponent } from '../portal-form/portal-form.component';

@Component({
  selector: 'app-violation-report',
  standalone: true,
  imports: [PortalFormComponent],
  templateUrl: './violation-report.component.html',
  styleUrls: ['./violation-report.component.scss'],
})
export class ViolationReportComponent {}
