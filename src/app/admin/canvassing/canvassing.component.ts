import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { CardModule } from 'primeng/card';
import { ButtonModule } from 'primeng/button';
import { DialogModule } from 'primeng/dialog';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { SupabaseService } from '../../services/supabase.service';
import { SHARES } from './voting-shares';

@Component({
  selector: 'app-canvassing',
  standalone: true,
  imports: [CommonModule, CardModule, ButtonModule, DialogModule, FormsModule],
  templateUrl: './canvassing.component.html',
  styleUrls: ['./canvassing.component.scss'],
})
export class CanvassingComponent implements OnInit {
  groups = [
    { label: '100s', from: 100, to: 199 },
    { label: '200s', from: 200, to: 299 },
    { label: '300s', from: 300, to: 399 },
    { label: '400s', from: 400, to: 499 },
    { label: '500s', from: 500, to: 599 },
  ];
  contactChoices = [
    'FOR Us',
    'Proxy collected',
    'AGAINST Us',
    'Reset',
  ];
  group = this.groups[0];
  rows: { unit: number | null; label: string; note: string; vote: string; proxy: string }[] = [];
  noteVisible = false;
  noteText = '';
  forPercent = '0.0';
  forCount = 0;
  activeUnit: number | null = null;
  contactChoice: string | null = null;
  contactNote = '';
  contactMessage = '';
  savingContact = false;
  signedInEmail = '';
  savedVisible = false;
  resultsVisible = false;
  resultsForCount = 0;
  resultsCollectedCount = 0;
  resultsAgainstCount = 0;
  popupLabel = '';

  constructor(
    private supabase: SupabaseService,
    private router: Router
  ) {}

  async ngOnInit() {
    const { data: user } = await this.supabase.getUser();
    this.signedInEmail = user?.user?.email || '';
    await this.load();
  }

  async load() {
    const { data: all, error: allError } = await this.supabase.client
      .from('election')
      .select('unit, vote, proxy');
    if (!allError) {
      const allRows = all || [];
      const stats = this.percentFor(allRows);
      this.forPercent = stats.percent;
      this.forCount = stats.count;

      let forTotal = 0;
      let collectedTotal = 0;
      let againstTotal = 0;
      for (const r of allRows) {
        const voteNorm = String(r.vote ?? '').trim().toUpperCase();
        const proxyNorm = String(r.proxy ?? '').trim().toLowerCase();
        if (proxyNorm === 'collected' || proxyNorm === 'proxy collected') {
          collectedTotal += 1;
        }
        if (voteNorm === 'FOR') {
          forTotal += 1;
        } else if (voteNorm === 'AGAINST') {
          againstTotal += 1;
        }
      }
      this.resultsForCount = forTotal;
      this.resultsCollectedCount = collectedTotal;
      this.resultsAgainstCount = againstTotal;
    }

    const { data, error } = await this.supabase.client
      .from('election')
      .select('unit, name, notes, vote, proxy')
      .gte('unit', this.group.from)
      .lte('unit', this.group.to)
      .order('unit');
    if (error) {
      console.error(error.message);
      this.rows = [];
      return;
    }

    this.rows = (data || []).map((row: any) => ({
      unit: row.unit,
      label: `${row.unit ?? ''} - ${row.name || ''}`.trim(),
      note: this.lastNote(row.notes),
      vote: row.vote || '',
      proxy: row.proxy || '',
    }));
  }

  openUnit(unit: number | null) {
    if (unit == null) return;
    this.router.navigate(['/admin/unit-search'], { queryParams: { unit } });
  }

  async showNote(row: { unit: number | null; label: string; note: string }) {
    this.activeUnit = row.unit;
    this.popupLabel = row.label;
    this.noteText = row.note || 'No note yet.';
    this.contactChoice = null;
    this.contactNote = '';
    this.contactMessage = '';
    this.noteVisible = true;
    if (row.unit == null) return;

    const { data } = await this.supabase.client
      .from('election')
      .select('vote, proxy')
      .eq('unit', row.unit)
      .maybeSingle();
    this.contactChoice = this.choiceFromRow(data?.vote, data?.proxy);
  }

  async saveContact() {
    if (this.activeUnit == null) return;
    const note = (this.contactNote || '').trim();
    if (!this.contactChoice && !note) {
      this.contactMessage = 'Choose a result or enter a note.';
      return;
    }

    this.savingContact = true;
    this.contactMessage = '';

    const today = new Date().toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
    const what = [this.contactChoice, note].filter(Boolean).join(' — ');
    const block = [
      `Date: ${today}`,
      `User: ${this.signedInEmail || 'unknown'}`,
      `Note: ${what}`,
    ].join('\n');
    const history = this.noteText && this.noteText !== 'No note yet.'
      ? `${this.noteText}\n\n${block}`
      : block;

    const patch: any = { notes: history };
    if (this.contactChoice) {
      const mapped = this.voteProxyFor(this.contactChoice);
      patch.vote = mapped.vote;
      patch.proxy = mapped.proxy;
    }

    const { error } = await this.supabase.client
      .from('election')
      .update(patch)
      .eq('unit', this.activeUnit);

    this.savingContact = false;
    if (error) {
      this.contactMessage = error.message;
      return;
    }

    this.noteText = history;
    this.contactNote = '';
    if (this.contactChoice === 'Reset') this.contactChoice = null;
    this.noteVisible = false;
    this.savedVisible = true;
    await this.load();
  }

  checkStyleClass(row: { vote: string; proxy: string }): string {
    const proxyNorm = String(row.proxy ?? '').trim().toLowerCase();
    const voteNorm = String(row.vote ?? '').trim().toUpperCase();
    if (proxyNorm === 'collected' || proxyNorm === 'proxy collected') return 'check-green';
    if (voteNorm === 'AGAINST') return 'check-against';
    if (voteNorm === 'FOR') return 'check-orange';
    return '';
  }

  sameGroup = (a: any, b: any) => a?.label === b?.label;

  private percentFor(rows: { unit: number | null; vote: string | null }[]): { percent: string; count: number } {
    let total = 0;
    let forShares = 0;
    let count = 0;
    for (const row of rows) {
      const share = row.unit != null ? SHARES[row.unit] : 0;
      if (!share) continue;
      total += share;
      if (row.vote === 'FOR') {
        forShares += share;
        count += 1;
      }
    }
    return {
      percent: total ? ((forShares / total) * 100).toFixed(1) : '0.0',
      count,
    };
  }

  private lastNote(notes: string | null): string {
    if (!notes) return '';
    const parts = notes.split(/\n\n+/).filter(Boolean);
    return parts[parts.length - 1] || '';
  }

  private voteProxyFor(choice: string | null): { vote: string | null; proxy: string | null } {
    switch (choice) {
      case 'FOR Us':
        return { vote: 'FOR', proxy: 'Promised' };
      case 'Proxy collected':
        return { vote: 'FOR', proxy: 'Collected' };
      case 'AGAINST Us':
        return { vote: 'AGAINST', proxy: null };
      case 'Reset':
        return { vote: null, proxy: null };
      default:
        return { vote: null, proxy: null };
    }
  }

  private choiceFromRow(vote: string | null, proxy: string | null): string | null {
    if (proxy === 'Collected') return 'Proxy collected';
    if (vote === 'FOR') return 'FOR Us';
    if (vote === 'AGAINST') return 'AGAINST Us';
    return null;
  }
}