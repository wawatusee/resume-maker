// api.js — Couche d'accès à api.php
const API = {
  base: 'api.php',

  async get(file) {
    const r = await fetch(`${this.base}?action=get&file=${file}`);
    return r.json();
  },

  async save(file, data) {
    const r = await fetch(`${this.base}?action=save&file=${file}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ data })
    });
    return r.json();
  },

  async saveItem(file, item) {
    const r = await fetch(`${this.base}?action=save_item&file=${file}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ item })
    });
    return r.json();
  },

  async deleteItem(file, id) {
    const r = await fetch(`${this.base}?action=delete_item&file=${file}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id })
    });
    return r.json();
  },

  async generateId(prefix) {
    const r = await fetch(`${this.base}?action=generate_id&prefix=${prefix}`);
    const d = await r.json();
    return d.id;
  },

  async saveCv(cv) {
    const r = await fetch(`${this.base}?action=save_cv`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ cv })
    });
    return r.json();
  },

  async deleteCv(id) {
    const r = await fetch(`${this.base}?action=delete_cv`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id })
    });
    return r.json();
  },

  async renderCv(cv_id) {
    const r = await fetch(`${this.base}?action=render_cv&cv_id=${cv_id}`);
    return r.json();
  }
};
