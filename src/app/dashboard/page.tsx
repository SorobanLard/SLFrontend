'use client';

import React, { Suspense } from 'react';
import DashboardHomePage from './home/page';
import DashboardLoading from './loading';

export default function DashboardPage() {
  return (
    <Suspense fallback={<DashboardLoading />}>
      <DashboardHomePage />
    </Suspense>
  );
}

