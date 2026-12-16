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
      photo: '/election-2027/danny.png',
      paragraphs: [
        'If elected, Danny will serve as President and Treasurer. He was Maintenance Coordinator at Westbury Square in 2022–2023.',
        'His background is in photography, graphics, and web programming. He founded and served as CEO and President of Crush Interactive, Inc. from 1996 to 2017, specializing in media production for the oil and gas industry.',
      ],
    },
    {
      name: 'Angie Furnari',
      photo: '/election-2027/angie-furnari.png',
      paragraphs: [
        'If elected, Angie will serve as Vice President. She has a background in real estate and teaching and brings practical experience in property matters and working with people.',
      ],
    },
    {
      name: 'Marianne Panuska',
      photo: '/election-2027/marianne-panuska.png',
      paragraphs: [
        'If elected, Marianne will serve as Secretary. She will focus on clear communication, accurate records, and keeping owners informed.',
      ],
    },
    {
      name: 'Tom Basch',
      photo: '/election-2027/tom-basch.png',
      paragraphs: [
        'If elected, Tom will serve as co-chair of the Landscape Committee, focusing on the pool area. Current chair Seth Rodecker will continue to focus on the townhome sections.',
      ],
    },
    {
      name: 'Carl Holz',
      photo: '/election-2027/carl-holz.png',
      paragraphs: [
        'If elected, Carl will chair the Parking and Rules Committee. He is well acquainted with the Association’s bylaws and rules and will work to apply them consistently and fairly.',
      ],
    },
  ];

  scrollTo(id: string) {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
}