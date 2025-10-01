export interface InputEntity {
  taxId?: string;
  name?: string;
  country?: string;
}

export interface LEIMatch {
  id: string;
  attributes: Record<string, any>;
}

export interface RelatedEntity {
  id: string;
}

export interface RelatedEntities {
  directParent: RelatedEntity | null;
  ultimateParent: RelatedEntity | null;
  directChildren: RelatedEntity[];
  ultimateChildren: RelatedEntity[];
}

export interface OutputResult {
  input: InputEntity;
  strategy: 'taxId' | 'name' | 'fuzzy' | 'none';
  matches: LEIMatch[];
  related?: RelatedEntities;
}

export type SearchStrategy = 'taxId' | 'name' | 'fuzzy';

