import { HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { FilterMetadata } from '../interfaces/filtermeta';
import { SortMeta } from '../interfaces/sortmeta';
import { DatePipe } from '@angular/common';

@Injectable({
  providedIn: 'root'
})
export class SieveParamsBuilder {
  primeNgToSieveMap = new Map<string, string>();
  datePipe = inject(DatePipe);

  constructor() {
    if (this.primeNgToSieveMap.size === 0) {
      this.initMap();
    }
  }
  private dateMatchModes = ['dateIs', 'dateBefore', 'dateAfter', 'dateIsNot']
  private initMap(): void {
    this.primeNgToSieveMap.set('startsWith', '_=*');
    this.primeNgToSieveMap.set('contains', '@=*');
    this.primeNgToSieveMap.set('endsWith', '_-=*');
    this.primeNgToSieveMap.set('equals', '==');
    this.primeNgToSieveMap.set('notEquals', '!=*');
    this.primeNgToSieveMap.set('in', '=='); // Needs special handle since its just contains with ors
    this.primeNgToSieveMap.set('lt', '<');
    this.primeNgToSieveMap.set('lte', '<=');
    this.primeNgToSieveMap.set('gt', '>');
    this.primeNgToSieveMap.set('before', '<');
    this.primeNgToSieveMap.set('after', '>');
    this.primeNgToSieveMap.set('dateIs', '==');
    this.primeNgToSieveMap.set('dateBefore', '<')
    this.primeNgToSieveMap.set('dateAfter', '>')
    this.primeNgToSieveMap.set('dateIsNot', '!=*')
  }
  public extractFilters(filters: { [fieldName: string]: FilterMetadata | FilterMetadata[] | undefined; }, existingParams?: HttpParams): HttpParams | undefined {
    if (!filters) {
      return;
    }
    const keys = Object.keys(filters);
    if (keys.length === 0) { // If object is empty return
      return;
    }
    const filtersStringList: string[] = [];

    keys.forEach((field) => { // Iterate through all fileds
      let filter = filters[field]; // Get the filters for field
      if (filter) { // If field has a filter
        if (this.isMultipleFilters(filter)) {

        }
        else {
          filter = filter as FilterMetadata;
          if (filter.value) { // If filter value exists since PrimeNg passes non-empty object with null values
            const filterOperator = filter.operator;
            let filterValue = filter.value;
            const matchMode = filter.matchMode;
            const sieveFilterMode = this.primeNgToSieveMap.get(matchMode!); // Get the sieve filter mapping
            if (sieveFilterMode) { // If mapping found
              if (matchMode === 'in' && Array.isArray(filterValue)) { // If using mutl select filter
                filterValue = filterValue.join('|');
              }
              if(this.dateMatchModes.includes(matchMode!)){
                if(matchMode === 'dateIs'){
                  let startDate = this.datePipe.transform(filterValue, `yyyy-MM-ddT00:00:00.0`);
                  let endDate = this.datePipe.transform(filterValue, 'yyyy-MM-ddT23:59:59.999');
                  let dateStartFilter = `${field}>=${startDate}`;
                  let dateEndFilter = `${field}<=${endDate}`;
                  filtersStringList.push(dateStartFilter);
                  filtersStringList.push(dateEndFilter);
                }
                else if(matchMode === 'dateIsNot') {
                  let startDate = this.datePipe.transform(filterValue, `yyyy-MM-ddT00:00:00.0`);
                  let endDate = this.datePipe.transform(filterValue, 'yyyy-MM-ddT23:59:59.999');
                  let dateStartFilter = `${field}<=${startDate}|`;
                  let dateEndFilter = `${field}>=${endDate}`;
                  filtersStringList.push(dateStartFilter);
                  filtersStringList.push(dateEndFilter);       
                }
                else {
                  filtersStringList.push(`${field}${sieveFilterMode}${this.datePipe.transform(filterValue, 'yyyy-MM-ddT00:00:00.000')}`);
                }
              }
              else {
                filtersStringList.push(`${field}${sieveFilterMode}${filterValue}`);
              }
  
            }
          }
        }
      }
    })
    if (filtersStringList.length === 0) {
      return;
    }
    const filtersString = filtersStringList.join(', ');
    if (existingParams) {
      // If client passed existing params append
      return existingParams.set('filters', filtersString);
    }
    else {
      // Else return new params
      return new HttpParams().set('filters', filtersString)
    }
  }
  public applySorting(sortOptions: SortMeta[] | undefined, existingParams?: HttpParams): HttpParams | undefined {
    if (!sortOptions) {
      return;
    }
    let sortParams = '';
    sortOptions = sortOptions as SortMeta[];
    const sortsStringList = sortOptions.map((sort: SortMeta) => { // For each sort item converts it to string or -string and appends to a list
      const sortField = sort.field;
      const sortOrder = sort.order;
      const sortString = `${sortOrder === -1 ? '-' : ''}${sortField}`;
      return sortString;
    });
    sortParams = sortsStringList.join(','); // Create a single string delimted by a comma
    if (existingParams) {
      return existingParams.set('sorts', sortParams);
    }
    else {
      return new HttpParams().set('sorts', sortParams);
    }
  }
  public applyPagination(pageSize: number | undefined | null, currentPage: number, existingParams?: HttpParams): HttpParams | undefined {
    if(!pageSize){
      return;
    }
    if (existingParams) {
      return existingParams.set('page', currentPage).set('pageSize', pageSize);
    }
    else {
      return new HttpParams()
        .set('page', currentPage)
        .set('pageSize', pageSize);
    }
  }
  private isMultipleFilters(value: FilterMetadata | FilterMetadata[]): value is FilterMetadata[] {
    return Array.isArray(value);
  }
}
