'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

export default function CertificateLookup() {
  const router = useRouter();
  const [invalid, setInvalid] = useState(false);

  return (
    <main className="mx-auto max-w-lg px-5 py-16">
      <h1 className="section-heading">Verify a certificate</h1>
      <p className="mt-2 text-ink-600">Enter the ID printed on a SorobanLard certificate.</p>
      <form
        className="card mt-6 space-y-4 p-6"
        onSubmit={(event) => {
          event.preventDefault();
          const id = String(new FormData(event.currentTarget).get('id') ?? '').trim();
          if (!id || id === '.' || id === '..' || /[\s/\\?#]/.test(id)) {
            setInvalid(true);
            return;
          }
          router.push(`/certificates/${encodeURIComponent(id)}`);
        }}
      >
        <label className="label" htmlFor="certificate-id">Certificate ID</label>
        <input
          className="input w-full"
          id="certificate-id"
          name="id"
          autoComplete="off"
          required
          aria-invalid={invalid}
          aria-describedby={invalid ? 'id-error' : undefined}
          onChange={() => setInvalid(false)}
        />
        {invalid && <p id="id-error" role="alert">Enter just the ID, without a link or spaces.</p>}
        <button className="btn-primary" type="submit">Verify certificate</button>
      </form>
    </main>
  );
}
