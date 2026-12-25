import { Component } from '@angular/core';
import { PortalFormComponent } from '../portal-form/portal-form.component';

@Component({
  selector: 'app-arch-request',
  standalone: true,
  imports: [PortalFormComponent],
  templateUrl: './arch-request.component.html',
  styleUrls: ['./arch-request.component.scss'],
})
export class ArchRequestComponent {}
