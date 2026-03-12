import axios from 'axios';

export class ElasticsearchService {
  constructor(config) {
    this.url = config.url;
    this.index = config.index;
    
    this.client = axios.create({
      baseURL: this.url,
      timeout: 10000,
      headers: { 'Content-Type': 'application/json' },
    });

    if (config.username && config.password) {
      this.client.defaults.auth = {
        username: config.username,
        password: config.password,
      };
    }
  }

  async testConnection() {
    try {
      await this.client.get('/');
      return { success: true };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }

  async search(queryPayload) {
    try {
      const response = await this.client.post(`/${this.index}/_search`, queryPayload);
      
      return {
        success: true,
        total: response.data.hits.total.value || 0,
        hits: response.data.hits.hits || [],
      };
    } catch (error) {
      return {
        success: false,
        total: 0,
        hits: [],
        error: error.message,
      };
    }
  }
}
