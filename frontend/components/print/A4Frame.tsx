'use client';

import { A4_CSS } from '@/src/lib/a4Document';
import { OFFICIAL_COMPANY, type CompanyLegalInfo } from '@/src/lib/company';
import { forwardRef, type ReactNode } from 'react';

type Props = {
  kicker: string;
  title: string;
  reference: string;
  date: string;
  company?: CompanyLegalInfo;
  siteLine?: string;
  footer?: string;
  children: ReactNode;
};

export const A4Frame = forwardRef<HTMLElement, Props>(function A4Frame(
  { kicker, title, reference, date, company = OFFICIAL_COMPANY, siteLine, footer, children },
  ref,
) {
  return (
    <article ref={ref} data-a4-print className="a4-sheet">
      <style>{A4_CSS}</style>
      <div className="a4-top" />
      <header className="a4-head">
        <div className="a4-brand">
          <img src="/logo.png" alt="AUTO RECHANGE" className="a4-logo" />
          <div>
            <strong>{company.companyName}</strong>
            <p>
              {siteLine || company.city}
              <br />
              {company.email}
              <br />
              {company.phone}
            </p>
          </div>
        </div>
        <div className="a4-doc">
          <p className="a4-kicker">{kicker}</p>
          <h1 className="a4-title">{title}</h1>
          <div className="a4-meta">
            N° document
            <b>{reference}</b>
            Date
            <b>{date}</b>
          </div>
        </div>
      </header>
      <div className="a4-body">{children}</div>
      <footer className="a4-foot">
        <strong>AUTO RECHANGE</strong>
        <br />
        {footer || `${company.city} · ${company.phone} · ${company.email}`}
      </footer>
    </article>
  );
});
