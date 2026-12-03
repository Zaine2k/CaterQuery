import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api } from '../api';
import { toggle } from '../lib/format';
import Chip from '../components/Chip';
import Loading from '../components/Loading';

const EMPTY = { name: '', description: '', photoUrl: '', ingredientIds: [], tagIds: [] };

export default function DishForm() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [form, setForm] = useState(null);
  const [tags, setTags] = useState([]);
  const [ingredients, setIngredients] = useState([]);
  const [newIngredient, setNewIngredient] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    Promise.all([id ? api.dish(id) : EMPTY, api.tags(), api.ingredients()]).then(([dish, t, i]) => {
      setForm(dish ?? EMPTY);
      setTags(t);
      setIngredients(i);
    });
  }, [id]);

  if (!form) return <Loading />;

  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });
  const toggleTag = (tagId) => setForm({ ...form, tagIds: toggle(form.tagIds, tagId) });

  async function addIngredient() {
    const name = newIngredient.trim();
    if (!name) return;
    const ing = await api.addIngredient(name);
    if (!ingredients.some((i) => i.id === ing.id)) setIngredients([...ingredients, ing]);
    if (!form.ingredientIds.includes(ing.id)) setForm({ ...form, ingredientIds: [...form.ingredientIds, ing.id] });
    setNewIngredient('');
  }

  async function save(e) {
    e.preventDefault();
    await api.saveDish(form);
    navigate('/dishes');
  }

  async function remove() {
    if (!confirm(`Delete "${form.name}"?`)) return;
    try {
      await api.deleteDish(form.id);
      navigate('/dishes');
    } catch (err) {
      setError(err.message);
    }
  }

  const tagChips = (kind) =>
    tags.filter((t) => t.kind === kind).map((t) => (
      <Chip key={t.id} kind={kind === 'allergen' ? 'allergen' : ''} on={form.tagIds.includes(t.id)} onClick={() => toggleTag(t.id)}>
        {t.name}
      </Chip>
    ));

  return (
    <form onSubmit={save} className="stack">
      <Link to="/dishes" className="back">← Dishes</Link>
      <h1>{id ? 'Edit dish' : 'New dish'}</h1>

      <section className="card form-grid">
        <label className="span-2">
          Name
          <input value={form.name} onChange={set('name')} required />
        </label>
        <label className="span-2">
          Description
          <textarea rows="2" value={form.description} onChange={set('description')} />
        </label>
        <label className="span-2">
          Photo URL
          <input type="url" value={form.photoUrl} onChange={set('photoUrl')} placeholder="https://" />
        </label>
      </section>

      <section className="card stack">
        <h2>Dietary</h2>
        <div className="chip-row">{tagChips('diet')}</div>
        <h2>Contains allergens</h2>
        <div className="chip-row">{tagChips('allergen')}</div>
      </section>

      <section className="card stack">
        <h2>Ingredients</h2>
        <div className="chip-row">
          {[...ingredients].sort((a, b) => a.name.localeCompare(b.name)).map((i) => (
            <Chip key={i.id} on={form.ingredientIds.includes(i.id)} onClick={() => setForm({ ...form, ingredientIds: toggle(form.ingredientIds, i.id) })}>
              {i.name}
            </Chip>
          ))}
        </div>
        <div className="inline">
          <input
            placeholder="Add an ingredient"
            value={newIngredient}
            onChange={(e) => setNewIngredient(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addIngredient(); } }}
          />
          <button type="button" className="btn" onClick={addIngredient}>Add</button>
        </div>
      </section>

      {error && <p className="error">{error}</p>}
      <div className="actions sticky-actions">
        <button className="btn primary">Save dish</button>
        <Link className="btn" to="/dishes">Cancel</Link>
        {id && <button type="button" className="btn danger push" onClick={remove}>Delete</button>}
      </div>
    </form>
  );
}
