import { Component, Input, OnChanges, OnInit, SimpleChanges, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { CardModule } from 'primeng/card';
import { SelectModule } from 'primeng/select';
import { ButtonModule } from 'primeng/button';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { MessageModule } from 'primeng/message';
import { MessageService } from 'primeng/api';
import { SupabaseService } from '../../services/supabase.service';
import { UnitService } from '../../services/unit.service';
import { ActivatedRoute } from '@angular/router';
import { FluidModule } from 'primeng/fluid';

@Component({
  selector: 'app-units',
  standalone: true,
  imports: [
    CommonModule,
    CardModule,
    SelectModule,
    ButtonModule,
    FormsModule,
    RouterModule,
    MessageModule,
    FluidModule,
  ],
  templateUrl: './units.component.html',
  styleUrls: ['./units.component.scss'],
})
export class UnitsComponent implements OnInit, OnChanges {
  @Input() ownerIdInput: string | null = null;
  @Input() unitInput: number | null = null;

  units: any[] = [];
  selectedUnit: number | null = null;
  residents: any[] = [];
  vehicles: any[] = [];
  owner: any = null;
  ownerOccupied = false;
  isAdmin = false;
  isDemo = false;
  ownerConfirmed = false;
  ownerHasAuth = false;
  residentsStatus: 'green' | 'red' | 'yellow' = 'red';
  vehiclesStatus: 'green' | 'red' | 'yellow' = 'red';
  private ready = false;
  private messageService = inject(MessageService);

  constructor(
    private supabaseService: SupabaseService,
    private unitService: UnitService,
    private route: ActivatedRoute
  ) {}

  async ngOnInit() {
    try {
      this.isAdmin = await this.supabaseService.isAdmin();
    } catch {
      this.isAdmin = false;
    }
    this.ready = true;
    await this.load();
  }

  ngOnChanges(changes: SimpleChanges) {
    if (!this.ready) return;
    if (changes['ownerIdInput'] || changes['unitInput']) {
      this.load();
    }
  }

  private loadDemoData() {
    this.isDemo = true;
    this.isAdmin = false;
    this.owner = {
      owner_id: 'demo-owner',
      firstname: 'Alex',
      lastname: 'Rivera (Sample)',
      cell: '(713) 555-0142',
      email: 'sample.owner@example.com',
      data_confirmed: true,
    };
    this.units = [{ unit: 101, owner_occupied: true }];
    this.selectedUnit = 101;
    this.ownerOccupied = true;
    this.residents = [
      {
        id: 'demo-res-1',
        firstname: 'Jordan',
        lastname: 'Rivera',
        cell: '(713) 555-0198',
        email: 'jordan.sample@example.com',
        data_confirmed: true,
      },
    ];
    this.vehicles = [
      {
        id: 'demo-veh-1',
        make: 'Toyota',
        model: 'Camry',
        color: 'Silver',
        tag: 'TX-DEMO1',
        data_confirmed: true,
      },
      {
        id: 'demo-veh-2',
        make: 'Honda',
        model: 'CR-V',
        color: 'Blue',
        tag: 'TX-DEMO2',
        data_confirmed: true,
      },
    ];
  }

  showDemoActionNotice(actionLabel: string) {
    this.messageService.add({
      severity: 'info',
      summary: 'Demo Preview',
      detail: `Sign in to ${actionLabel}. Right now you are viewing sample data.`,
    });
  }

  telHref(phone: string | null | undefined): string {
    if (!phone) return '';
    return 'tel:' + phone.replace(/[^\d+]/g, '');
  }

  private async load() {
    const unitParam = this.unitInput != null
      ? String(this.unitInput)
      : this.route.snapshot.queryParamMap.get('unit');
    const ownerIdParam = this.ownerIdInput || this.route.snapshot.queryParamMap.get('ownerId');

    let user: any = null;
    try {
      const res = await this.supabaseService.getUser();
      user = res.data?.user ?? null;
    } catch {
      user = null;
    }

    if (!user) {
      this.loadDemoData();
      return;
    }

    this.isDemo = false;
    let ownerId: string | null = null;

    if (unitParam && this.isAdmin && !ownerIdParam) {
      const { data: unitOwners, error: unitError } = await this.supabaseService.client
        .from('unit_owners')
        .select('owner_id')
        .eq('unit', Number(unitParam));
      if (unitError || !unitOwners || unitOwners.length === 0) {
        console.error('Error fetching unit owner:', unitError?.message);
        return;
      }
      ownerId = unitOwners[0].owner_id;
    } else if (ownerIdParam && this.isAdmin) {
      ownerId = ownerIdParam;
    } else {
      const { data: ownerRow } = await this.supabaseService.client
        .from('owners')
        .select('owner_id')
        .eq('uuid', user.id)
        .single();
      ownerId = ownerRow?.owner_id || null;
    }

    if (!ownerId) return;

    const { data: ownerData, error: ownerError } = await this.supabaseService.client
      .from('owners')
      .select('owner_id, firstname, lastname, cell, email, data_confirmed, uuid')
      .eq('owner_id', ownerId)
      .single();
    if (ownerError) {
      console.error('Error fetching owner:', ownerError.message);
      return;
    }

    this.owner = ownerData;
    this.ownerConfirmed = !!ownerData.data_confirmed;
    this.ownerHasAuth = !!ownerData.uuid;

    const { data, error } = await this.supabaseService.client
      .from('unit_owners')
      .select('unit, units!inner(unit, owner_occupied)')
      .eq('owner_id', ownerId);
    if (error) {
      console.error('Error fetching units:', error.message);
    } else {
      this.units = (data || []).map((uo: any) => ({
        unit: uo.units.unit,
        owner_occupied: !!uo.units.owner_occupied,
      }));
    }

    if (this.units.length > 0) {
      const requested = unitParam ? Number(unitParam) : null;
      const match = requested ? this.units.find((u) => u.unit === requested) : null;
      this.selectedUnit = match ? match.unit : this.units[0].unit;
      this.applyOccupancy(this.selectedUnit);
      this.unitService.setSelectedUnit(this.selectedUnit);
      if (this.selectedUnit !== null) {
        await this.loadUnitDetails(this.selectedUnit);
      }
    }
  }

  private applyOccupancy(unit: number | null) {
    const row = this.units.find((u) => u.unit === unit);
    this.ownerOccupied = !!row?.owner_occupied;
  }

  async loadUnitDetails(unit: number | null) {
    this.applyOccupancy(unit);

    const { data: resData, error: resError } = await this.supabaseService.client
      .from('residents')
      .select('id, firstname, lastname, cell, email, data_confirmed')
      .eq('unit', unit);
    if (resError) {
      console.error('Error fetching residents:', resError.message);
    } else {
      this.residents = resData || [];
    }

    const { data: vehData, error: vehError } = await this.supabaseService.client
      .from('parking')
      .select('id, make, model, color, tag, data_confirmed')
      .eq('unit', unit);
    if (vehError) {
      console.error('Error fetching vehicles:', vehError.message);
    } else {
      this.vehicles = vehData || [];
    }

    this.residentsStatus = this.residentsSectionStatus();
    this.vehiclesStatus = this.sectionStatus(this.vehicles);
  }

  async onOccupiedChange(checked: boolean) {
    if (this.isDemo || this.selectedUnit == null) return;
    const previous = this.ownerOccupied;
    this.ownerOccupied = checked;

    const { error } = await this.supabaseService.client
      .from('units')
      .update({ owner_occupied: checked })
      .eq('unit', this.selectedUnit);

    if (error) {
      this.ownerOccupied = previous;
      console.error(error.message);
      return;
    }

    const row = this.units.find((u) => u.unit === this.selectedUnit);
    if (row) row.owner_occupied = checked;
    this.residentsStatus = this.residentsSectionStatus();
  }

  async onUnitChange(event: any) {
    const newUnit = event.value;
    if (newUnit !== null) {
      this.selectedUnit = newUnit;
      this.unitService.setSelectedUnit(this.selectedUnit);
      await this.loadUnitDetails(this.selectedUnit);
    }
  }

  private residentsSectionStatus(): 'green' | 'red' | 'yellow' {
    const flags: boolean[] = this.residents.map((r) => !!r.data_confirmed);
    if (this.ownerOccupied) {
      flags.unshift(this.ownerConfirmed);
    }
    return this.statusFromFlags(flags);
  }

  private sectionStatus(rows: any[]): 'green' | 'red' | 'yellow' {
    return this.statusFromFlags((rows || []).map((r) => !!r.data_confirmed));
  }

  private statusFromFlags(flags: boolean[]): 'green' | 'red' | 'yellow' {
    if (!flags.length) return 'red';
    const confirmed = flags.filter((f) => f).length;
    if (confirmed === flags.length) return 'green';
    if (flags.length > 1 && confirmed > 0 && confirmed < flags.length) return 'yellow';
    return 'red';
  }
}
