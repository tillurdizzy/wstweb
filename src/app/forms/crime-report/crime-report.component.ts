import { Component } from '@angular/core';
import { PortalFormComponent } from '../portal-form/portal-form.component';

@Component({
  selector: 'app-crime-report',
  standalone: true,
  imports: [PortalFormComponent],
  templateUrl: './crime-report.component.html',
  styleUrls: ['./crime-report.component.scss'],
})
export class CrimeReportComponent {}
