import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { api } from '../api';
import { useFeedback } from '../lib/feedback';
import { findDishPhoto } from '../lib/photoSearch';
import {
  Button, ButtonLink, Card, Chip, ChipGroup, ErrorText, Field, FormActions, Loading, PageHeader, SpiceMeter, TagBadges,
} from '../components';

const EMPTY = { name: '', description: '', photoUrl: '', course: 'MAIN', pricePerGuest: '', spiceLevel: 0, ingredientIds: [], tagIds: [] };

// Where the dish sits in a meal. The menu page groups dishes under these headings.
const SPICE = [[0, 'None'], [1, 'Mild'], [2, 'Medium'], [3, 'Hot']];
const COURSES = [['APPETIZER', 'Appetizer'], ['MAIN', 'Main'], ['SIDE', 'Side'], ['DESSERT', 'Dessert'], ['DRINK', 'Drink']];

export default function DishForm() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { toast, ask } = useFeedback();
  const [form, setForm] = useState(null);
  const [tags, setTags] = useState([]);
  const [ingredients, setIngredients] = useState([]);
  const [newIngredient, setNewIngredient] = useState({ name: '', allergenIds: [] });
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [photoNote, setPhotoNote] = useState('');
  const [finding, setFinding] = useState(false);

  useEffect(() => {
    Promise.all([id ? api.dish(id) : EMPTY, api.tags(), api.ingredients()])
      .then(([dish, t, i]) => {
        setForm(dish ?? EMPTY);
        setTags(t);
        setIngredients(i);
      })
      .catch((err) => setError(err.message));
  }, [id]);

  if (!form) return error ? <ErrorText>{error}</ErrorText> : <Loading />;

  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });
  const tagsOf = (kind) => tags.filter((t) => t.kind === kind);

  // Only dietary categories are chosen by hand. A dish's allergens come from its
  // ingredients (the database works them out), so they are shown here, not toggled.
  const allergenIds = [
    ...new Set(ingredients.filter((i) => form.ingredientIds.includes(i.id)).flatMap((i) => i.allergenIds)),
  ];

  // Every vegan dish is also vegetarian: ticking Vegan ticks both, and unticking Vegetarian unticks both.
  function setDiets(tagIds) {
    const idOf = (name) => tags.find((t) => t.kind === 'diet' && t.name.toLowerCase() === name)?.id;
    const vegan = idOf('vegan');
    const vegetarian = idOf('vegetarian');
    let next = tagIds;
    if (vegan && vegetarian && next.includes(vegan) && !next.includes(vegetarian)) {
      next = form.tagIds.includes(vegetarian) ? next.filter((t) => t !== vegan) : [...next, vegetarian];
    }
    setForm({ ...form, tagIds: next });
  }

  async function addIngredient() {
    const name = newIngredient.name.trim();
    if (!name) return;
    setError('');
    try {
      const ing = await api.addIngredient(name, newIngredient.allergenIds);
      if (!ingredients.some((i) => i.id === ing.id)) setIngredients([...ingredients, ing]);
      if (!form.ingredientIds.includes(ing.id)) setForm({ ...form, ingredientIds: [...form.ingredientIds, ing.id] });
      setNewIngredient({ name: '', allergenIds: [] });
    } catch (err) {
      setError(err.message);
    }
  }

  // Looks up a photo for the dish name and puts its link in the Photo URL field.
  async function findPhoto() {
    if (!form.name.trim()) return setPhotoNote('Enter the dish name first.');
    setFinding(true);
    setPhotoNote('');
    const url = await findDishPhoto(form.name);
    setFinding(false);
    if (url) setForm((f) => ({ ...f, photoUrl: url }));
    else setPhotoNote('No photo found for that name. Paste a link instead.');
  }

  async function save(e) {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      // A dish saved without a photo gets the first one found for its name.
      const photoUrl = form.photoUrl.trim() || (await findDishPhoto(form.name)) || '';
      const price = form.pricePerGuest === '' || form.pricePerGuest == null ? null : Number(form.pricePerGuest);
      await api.saveDish({ ...form, photoUrl, pricePerGuest: price, spiceLevel: Number(form.spiceLevel) || 0 });
      toast(id ? 'Dish saved' : 'Dish added');
      navigate('/dishes');
    } catch (err) {
      setError(err.message);
      setSaving(false);
    }
  }

  async function remove() {
    if (!(await ask({ title: `Delete ${form.name}?`, text: 'This cannot be undone.', action: 'Delete' }))) return;
    try {
      await api.deleteDish(form.id);
      toast('Dish deleted');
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
        <div className="chip-row span-2">
          <Button size="small" onClick={findPhoto} disabled={finding}>{finding ? 'Searching…' : 'Find a photo'}</Button>
          {form.photoUrl && <Button size="small" onClick={() => setForm({ ...form, photoUrl: '' })}>Remove photo</Button>}
        </div>
        <p className="muted span-2">{photoNote || 'Leave it empty and a photo is found for you when you save.'}</p>
        {form.photoUrl && (
          <img className="span-2" src={form.photoUrl} alt="" style={{ width: '100%', maxHeight: 220, objectFit: 'cover', borderRadius: 'var(--radius)' }} />
        )}
        <div className="chip-row span-2">
          <span className="label">Course</span>
          {COURSES.map(([value, label]) => (
            <Chip key={value} on={(form.course ?? 'MAIN') === value} onClick={() => setForm({ ...form, course: value })}>{label}</Chip>
          ))}
        </div>
        <Field label="Price per guest (CAD)">
          <input
            type="number" inputMode="decimal" step="0.01" min="0" placeholder="Price on request"
            value={form.pricePerGuest ?? ''} onChange={set('pricePerGuest')}
          />
        </Field>
        <div className="chip-row span-2">
          <span className="label">Spice level</span>
          {SPICE.map(([value, label]) => (
            <Chip key={value} on={Number(form.spiceLevel ?? 0) === value} onClick={() => setForm({ ...form, spiceLevel: value })}>{label}</Chip>
          ))}
          <SpiceMeter level={Number(form.spiceLevel ?? 0)} />
        </div>
      </Card>

      <Card as="section" className="stack">
        <h2>Dietary</h2>
        <ChipGroup options={tagsOf('diet')} value={form.tagIds} onChange={setDiets} />
        <h2>Contains allergens</h2>
        {allergenIds.length ? (
          <TagBadges tagIds={allergenIds} tags={tags} />
        ) : (
          <p className="muted">No allergens in the chosen ingredients.</p>
        )}
        <p className="muted">Worked out from the ingredients below.</p>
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
            value={newIngredient.name}
            onChange={(e) => setNewIngredient({ ...newIngredient, name: e.target.value })}
            onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addIngredient(); } }}
          />
          <Button onClick={addIngredient}>Add</Button>
        </div>
        {newIngredient.name.trim() && (
          <ChipGroup
            label="It contains"
            kind="allergen"
            options={tagsOf('allergen')}
            value={newIngredient.allergenIds}
            onChange={(ids) => setNewIngredient({ ...newIngredient, allergenIds: ids })}
          />
        )}
      </Card>

      <ErrorText>{error}</ErrorText>
      <FormActions>
        <Button type="submit" variant="primary" disabled={saving}>{saving ? 'Saving…' : 'Save dish'}</Button>
        <ButtonLink to="/dishes">Cancel</ButtonLink>
        {id && <Button variant="danger" className="push" onClick={remove}>Delete</Button>}
      </FormActions>
    </form>
  );
}
