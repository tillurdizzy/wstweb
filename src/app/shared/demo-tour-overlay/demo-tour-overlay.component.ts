import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { DemoTourService } from '../../services/demo-tour.service';

@Component({
  selector: 'app-demo-tour-overlay',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './demo-tour-overlay.component.html',
  styleUrls: ['./demo-tour-overlay.component.scss'],
})
export class DemoTourOverlayComponent {
  tour = inject(DemoTourService);
}
