import axios, { AxiosInstance } from 'axios';
import type { LEIMatch, RelatedEntity, RelatedEntities } from './types.js';

export class GleifClient {
  private client: AxiosInstance;
  private readonly baseURL = 'https://api.gleif.org/api/v1';

  constructor() {
    this.client = axios.create({
      baseURL: this.baseURL,
      headers: {
        'Accept': 'application/vnd.api+json',
      },
      timeout: 30000,
    });
  }

  /**
   * Search by tax/registry ID
   */
  async searchByTaxId(taxId: string, country?: string): Promise<LEIMatch[]> {
    try {
      const params: any = {
        'filter[entity.registeredAs]': taxId,
      };
      
      if (country) {
        params['filter[entity.legalAddress.country]'] = country;
      }

      const response = await this.client.get('/lei-records', { params });
      return this.parseRecords(response.data);
    } catch (error) {
      console.error(`Error searching by taxId: ${error}`);
      return [];
    }
  }

  /**
   * Search by entity name and country
   */
  async searchByName(name: string, country?: string): Promise<LEIMatch[]> {
    try {
      const params: any = {
        'filter[entity.legalName]': name,
      };

      if (country) {
        params['filter[entity.legalAddress.country]'] = country;
      }

      const response = await this.client.get('/lei-records', { params });
      return this.parseRecords(response.data);
    } catch (error) {
      console.error(`Error searching by name: ${error}`);
      return [];
    }
  }

  /**
   * Fuzzy search by name (full text search)
   */
  async searchFuzzy(name: string, country?: string): Promise<LEIMatch[]> {
    try {
      const params: any = {
        'filter[fulltext]': name,
      };

      if (country) {
        params['filter[entity.legalAddress.country]'] = country;
      }

      const response = await this.client.get('/lei-records', { params });
      return this.parseRecords(response.data);
    } catch (error) {
      console.error(`Error in fuzzy search: ${error}`);
      return [];
    }
  }

  /**
   * Get relationship data for a given LEI
   */
  async getRelationships(lei: string): Promise<RelatedEntities> {
    const result: RelatedEntities = {
      directParent: null,
      ultimateParent: null,
      directChildren: [],
      ultimateChildren: [],
    };

    try {
      // Get relationships where this entity is the child (to find parents)
      const childOfResponse = await this.client.get('/relationship-records', {
        params: {
          'filter[relationship.relationshipStatus]': 'ACTIVE',
          'filter[startNode]': lei,
        },
      });

      if (childOfResponse.data?.data) {
        for (const rel of childOfResponse.data.data) {
          const type = rel.attributes?.relationship?.relationshipType;
          const endNode = rel.attributes?.relationship?.endNode;

          if (!endNode) continue;

          if (type === 'IS_DIRECTLY_CONSOLIDATED_BY') {
            result.directParent = { id: endNode.id || endNode };
          } else if (type === 'IS_ULTIMATELY_CONSOLIDATED_BY') {
            result.ultimateParent = { id: endNode.id || endNode };
          }
        }
      }

      // Get relationships where this entity is the parent (to find children)
      const parentOfResponse = await this.client.get('/relationship-records', {
        params: {
          'filter[relationship.relationshipStatus]': 'ACTIVE',
          'filter[endNode]': lei,
        },
      });

      if (parentOfResponse.data?.data) {
        for (const rel of parentOfResponse.data.data) {
          const type = rel.attributes?.relationship?.relationshipType;
          const startNode = rel.attributes?.relationship?.startNode;

          if (!startNode) continue;

          if (type === 'IS_DIRECTLY_CONSOLIDATED_BY') {
            result.directChildren.push({ id: startNode.id || startNode });
          } else if (type === 'IS_ULTIMATELY_CONSOLIDATED_BY') {
            result.ultimateChildren.push({ id: startNode.id || startNode });
          }
        }
      }
    } catch (error) {
      console.error(`Error fetching relationships for LEI ${lei}: ${error}`);
    }

    return result;
  }

  /**
   * Parse API response into our LEIMatch format
   */
  private parseRecords(data: any): LEIMatch[] {
    if (!data?.data || !Array.isArray(data.data)) {
      return [];
    }

    return data.data.map((record: any) => ({
      id: record.id,
      attributes: record.attributes || {},
    }));
  }
}

