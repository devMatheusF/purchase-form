import React, { useEffect, useState } from 'react';
import { purchaseDB, type PurchaseDraft } from '../db/IndexedStorage';

interface FormData {
  name: string;
  department: string;
  quantity: string;
  price: string;
  category: string;
}

export default function PurchaseForm() {
  //TODO: mudar para estrutura do IProcure
  const [formData, setFormData] = useState<FormData>({
    name: '',
    department: '',
    quantity: '',
    price: '',
    category: '',
  });

  const [files, setFiles] = useState<File[]>([]);
  const DRAFT_ID = 'current';

  useEffect(() => {
    (async () => {
      const draft = await purchaseDB.get(DRAFT_ID);
      if (draft) {
        setFormData({
          name: draft.data.fields.name ?? '',
          department: draft.data.fields.department ?? '',
          quantity: draft.data.fields.quantity ?? '',
          price: draft.data.fields.price ?? '',
          category: draft.data.fields.category ?? '',
        });
        const restoredFiles = draft.data.files.map(
          (f) => new File([f.blob], f.name, { type: f.blob.type })
        );
        setFiles(restoredFiles);
      }
    })();
  }, []);

  let saveTimeout: number | undefined;
  //esse cara basicamente faz um debounce para salvar o rascunho
  //ou seja, espera o usuario parar de digitar por 700ms para salvar
  const saveDraft = (data: FormData, files: File[]) => {
    clearTimeout(saveTimeout);
    saveTimeout = window.setTimeout(async () => {
      const draft: PurchaseDraft = {
        id: DRAFT_ID,
        updatedAt: Date.now(),
        data: {
          fields: data,
          files: await Promise.all(
            files.map(async (file) => ({
              name: file.name,
              blob: new Blob([await file.arrayBuffer()], { type: file.type }),
            }))
          ),
        },
      };
      await purchaseDB.put(draft);
    }, 700);
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    const newData = { ...formData, [name]: value };
    setFormData(newData);
    saveDraft(newData, files);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files) return;
    const newFiles = Array.from(e.target.files);
    setFiles(newFiles);
    saveDraft(formData, newFiles);
  };

  const handleClear = async () => {
    await purchaseDB.delete(DRAFT_ID);
    setFormData({ name: '', department: '', quantity: '', price: '', category: '' });
    setFiles([]);
  };

  return (
    <form className="p-4 space-y-3 max-w-md mx-auto">
      <h2 className="text-xl font-semibold">Purchase Request</h2>

      <input name="name" value={formData.name} onChange={handleChange} placeholder="Product name" />
      <input name="department" value={formData.department} onChange={handleChange} placeholder="Department" />
      <input name="quantity" value={formData.quantity} onChange={handleChange} placeholder="Quantity" />
      <input name="price" value={formData.price} onChange={handleChange} placeholder="Price" />

      <select name="category" value={formData.category} onChange={handleChange}>
        <option value="">Select category</option>
        <option value="hardware">Hardware</option>
        <option value="software">Software</option>
        <option value="services">Services</option>
      </select>

      <input type="file" multiple onChange={handleFileChange} />

      {files.length > 0 && (
        <ul>
          {files.map((f) => (
            <li key={f.name}>{f.name}</li>
          ))}
        </ul>
      )}

      <button type="button" onClick={handleClear}>Clear Draft</button>
    </form>
  );
}
