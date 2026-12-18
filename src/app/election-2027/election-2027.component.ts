import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { CardModule } from 'primeng/card';
import { ButtonModule } from 'primeng/button';
import { FluidModule } from 'primeng/fluid';

@Component({
  selector: 'app-election-2027',
  standalone: true,
  imports: [CommonModule, CardModule, ButtonModule, FluidModule],
  templateUrl: './election-2027.component.html',
  styleUrls: ['./election-2027.component.scss'],
})
export class Election2027Component {
  candidates = [
    {
      name: 'James "Danny" Sheives',
      photo: '/election-2027/danny-sheives.jpg',
      paragraphs: [
        'Danny brings years of management and leadership experience, along with a strong focus on fiscal responsibility. As the founder, CEO, and President of a successful media production company for 20 years, he handled day-to-day operations, payroll, corporate responsibilities, taxes, customer relations, and employee leadership. He was Maintenance Coordinator at Westbury Square in 2022–2023. This combination of hands-on Association experience and broad business leadership is uniquely suited for service on the Board.'
      ],
    },
    {
      name: 'Angie Furnari',
      photo: '/election-2027/angie-furnari.jpg',
      paragraphs: [
        'Angie brings extensive community and professional experience, including four years as a Westbury Civic Club Section Director and six years as a TREC-licensed realtor. Her 25 years as a public school educator, leader, and administrator developed strong skills in project planning, fiscal responsibility, legal compliance, and building consensus. She is committed to sound fiscal management, timely completion of work orders, transparent records, and holding the management company accountable.',
      ],
    },
    {
      name: 'Marianne Panuska',
      photo: '/election-2027/marianne-panuska.jpg',
      paragraphs: [
        'Marianne has lived at Westbury Square since August 2002 and brings a long-term owner’s perspective. Her years as a hospital and hospice social worker developed strong skills in listening, problem-solving, and working with people under difficult circumstances—qualities that are valuable when addressing owner concerns and building consensus. She will focus on accurate records, clear communication, and keeping owners informed.',
      ],
    },
    {
      name: 'Tom Basch',
      photo: '/election-2027/tom-basch.jpg',
      paragraphs: [
        'Tom is a homeowner, investor, and active member of the community. He owns four condos at Westbury Square and lives in the pool area. Since 2022 he has volunteered watering, weeding, planting, and pruning the landscaping around the pool and the Westbury Square sign on Chimney Rock. He brings practical experience, financial understanding, and property management knowledge, and is committed to spending Association money wisely and fostering transparency.',
      ],
    },
    {
      name: 'Carl Holz',
      photo: '/election-2027/carl-holz.jpg',
      paragraphs: [
        'Carl Holz has lived at Westbury Square since 1996, owns several units, and has served on the Board twice before. For 19 years he owned and operated his own handyman business, Mr. Fix It, serving owners here at Westbury Square and in other Houston communities. He is a military veteran and has served on the Board of the Elks Lodge, where he has been a member for 25 years.',
      ],
    },
  ];

  scrollTo(id: string) {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
}