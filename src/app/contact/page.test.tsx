import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';

const mockToastSuccess = jest.fn();
const mockToastError = jest.fn();

jest.mock('@/components/layout/TopBar', () => ({
  __esModule: true,
  default: () => <div data-testid="top-bar">TopBar</div>,
}));

jest.mock('@/components/ui/ToastProvider', () => ({
  __esModule: true,
  useToastContext: () => ({
    success: mockToastSuccess,
    error: mockToastError,
    info: jest.fn(),
    warning: jest.fn(),
  }),
}));

jest.mock('@/lib/api/services', () => ({
  __esModule: true,
  contactApi: {
    submitContactForm: jest.fn(),
  },
}));

import ContactPage from './page';
import { contactApi } from '@/lib/api/services';

const submitContactFormMock = contactApi.submitContactForm as jest.Mock;

describe('ContactPage', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('renders the header, form fields, submit button, and sidebar info cards', () => {
    render(<ContactPage />);

    expect(screen.getByTestId('top-bar')).toBeInTheDocument();

    // Header
    expect(screen.getByRole('heading', { name: /contact/i })).toBeInTheDocument();

    // Form fields
    expect(screen.getByLabelText(/name/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/email/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/subject/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/message/i)).toBeInTheDocument();

    // Submit button
    expect(screen.getByRole('button', { name: /send|submit/i })).toBeInTheDocument();

    // Sidebar info cards
    expect(screen.getByText(/email/i)).toBeInTheDocument();
    expect(screen.getByText(/phone/i)).toBeInTheDocument();
    expect(screen.getByText(/address/i)).toBeInTheDocument();
  });

  it('shows validation errors on empty submit', async () => {
    render(<ContactPage />);

    fireEvent.click(screen.getByRole('button', { name: /send|submit/i }));

    await waitFor(() => {
      expect(screen.getAllByRole('alert').length).toBeGreaterThan(0);
    });

    expect(submitContactFormMock).not.toHaveBeenCalled();
  });

  it('shows validation errors on invalid email', async () => {
    render(<ContactPage />);

    fireEvent.change(screen.getByLabelText(/name/i), { target: { value: 'Jane Doe' } });
    fireEvent.change(screen.getByLabelText(/email/i), { target: { value: 'not-an-email' } });
    fireEvent.change(screen.getByLabelText(/subject/i), { target: { value: 'Hello' } });
    fireEvent.change(screen.getByLabelText(/message/i), { target: { value: 'Test message' } });

    fireEvent.click(screen.getByRole('button', { name: /send|submit/i }));

    await waitFor(() => {
      expect(screen.getAllByRole('alert').length).toBeGreaterThan(0);
    });

    expect(submitContactFormMock).not.toHaveBeenCalled();
  });

  it('submits successfully and shows success message with toast', async () => {
    submitContactFormMock.mockResolvedValueOnce({ success: true });

    render(<ContactPage />);

    fireEvent.change(screen.getByLabelText(/name/i), { target: { value: 'Jane Doe' } });
    fireEvent.change(screen.getByLabelText(/email/i), { target: { value: 'jane@example.com' } });
    fireEvent.change(screen.getByLabelText(/subject/i), { target: { value: 'Hello' } });
    fireEvent.change(screen.getByLabelText(/message/i), { target: { value: 'Test message' } });

    fireEvent.click(screen.getByRole('button', { name: /send|submit/i }));

    await waitFor(() => {
      expect(submitContactFormMock).toHaveBeenCalledWith({
        name: 'Jane Doe',
        email: 'jane@example.com',
        subject: 'Hello',
        message: 'Test message',
      });
    });

    await waitFor(() => {
      expect(mockToastSuccess).toHaveBeenCalled();
    });

    expect(screen.getByText(/thank you|success|sent/i)).toBeInTheDocument();
  });

  it('shows error message and toast when API fails', async () => {
    submitContactFormMock.mockRejectedValueOnce(new Error('Network error'));

    render(<ContactPage />);

    fireEvent.change(screen.getByLabelText(/name/i), { target: { value: 'Jane Doe' } });
    fireEvent.change(screen.getByLabelText(/email/i), { target: { value: 'jane@example.com' } });
    fireEvent.change(screen.getByLabelText(/subject/i), { target: { value: 'Hello' } });
    fireEvent.change(screen.getByLabelText(/message/i), { target: { value: 'Test message' } });

    fireEvent.click(screen.getByRole('button', { name: /send|submit/i }));

    await waitFor(() => {
      expect(mockToastError).toHaveBeenCalled();
    });

    expect(screen.getByText(/error|failed|went wrong/i)).toBeInTheDocument();
  });
});