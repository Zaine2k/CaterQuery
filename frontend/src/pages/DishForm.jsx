import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { api } from '../api';
import { Button, ButtonLink, Card, ChipGroup, ErrorText, Field, FormActions, Loading, PageHeader } from '../components';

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
  const tagsOf = (kind) => tags.filter((t) => t.kind === kind);
  // Diet and allergen chips both toggle ids in the same tagIds list.
  const setTagIds = (tagIds) => setForm({ ...form, tagIds });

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

  return (
    <form onSubmit={save} className="stack">
      <PageHeader title={id ? 'Edit dish' : 'New dish'} back={{ to: '/dishes', label: 'Dishes' }} />

      <Card as="section" className="form-grid">
        <Field label="Name" wide>
          <input value={form.name} onChange={set('name')} required />
        </Field>
        <Field label="Description" wide>
          <textarea rows="2" value={form.description} onChange={set('description')} />
        </Field>
        <Field label="Photo URL" wide>
          <input type="url" value={form.photoUrl} onChange={set('photoUrl')} placeholder="https://" />
        </Field>
      </Card>

      <Card as="section" className="stack">
        <h2>Dietary</h2>
        <ChipGroup options={tagsOf('diet')} value={form.tagIds} onChange={setTagIds} />
        <h2>Contains allergens</h2>
        <ChipGroup kind="allergen" options={tagsOf('allergen')} value={form.tagIds} onChange={setTagIds} />
      </Card>

      <Card as="section" title="Ingredients" className="stack">
        <ChipGroup
          options={[...ingredients].sort((a, b) => a.name.localeCompare(b.name))}
          value={form.ingredientIds}
          onChange={(ingredientIds) => setForm({ ...form, ingredientIds })}
        />
        <div className="inline">
          <input
            placeholder="Add an ingredient"
            value={newIngredient}
            onChange={(e) => setNewIngredient(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addIngredient(); } }}
          />
          <Button onClick={addIngredient}>Add</Button>
        </div>
      </Card>

      <ErrorText>{error}</ErrorText>
      <FormActions>
        <Button type="submit" variant="primary">Save dish</Button>
        <ButtonLink to="/dishes">Cancel</ButtonLink>
        {id && <Button variant="danger" className="push" onClick={remove}>Delete</Button>}
      </FormActions>
    </form>
  );
}
