import React from 'react';
import { render, screen, fireEvent, act } from '@testing-library/react';
import TeachPage from './page';

jest.mock('@/components/Header', () => ({
  __esModule: true,
  default: () => <div data-testid="header">Header</div>,
}));

jest.mock('@/components/InstructorTestimonials', () => ({
  __esModule: true,
  default: () => <div data-testid="instructor-testimonials">Instructor Testimonials</div>,
}));

const mockToastSuccess = jest.fn();
const mockToastError = jest.fn();

jest.mock('@/contexts/ToastContext', () => ({
  __esModule: true,
  useToastContext: () => ({
    success: mockToastSuccess,
    error: mockToastError,
  }),
}));

describe('TeachPage', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('renders the hero heading and key sections under typical conditions', () => {
    render(<TeachPage />);

    expect(screen.getByTestId('header')).toBeInTheDocument();
    expect(screen.getByText('Share Your Knowledge, Earn Income')).toBeInTheDocument();
    expect(screen.getByText('How It Works in 3 Simple Steps')).toBeInTheDocument();
    expect(screen.getByTestId('instructor-testimonials')).toBeInTheDocument();
    expect(screen.getByText('Instructor Application Form')).toBeInTheDocument();
  });

  it('scrolls to the form when the Start Teaching button is clicked', () => {
    const scrollIntoViewMock = jest.fn();
    Element.prototype.scrollIntoView = scrollIntoViewMock;

    render(<TeachPage />);

    const startTeachingButton = screen.getByRole('button', { name: /start teaching/i });
    fireEvent.click(startTeachingButton);

    expect(scrollIntoViewMock).toHaveBeenCalled();
  });

  it('shows validation errors when submitting an empty form', () => {
    render(<TeachPage />);

    const submitButton = screen.getByRole('button', { name: /submit application/i });
    fireEvent.click(submitButton);

    expect(screen.getByText(/name is required/i)).toBeInTheDocument();
    expect(screen.getByText(/email is required/i)).toBeInTheDocument();
    expect(screen.getByText(/motivation is required/i)).toBeInTheDocument();
  });

  it('shows an error for an invalid email address', () => {
    render(<TeachPage />);

    const nameInput = screen.getByLabelText(/full name/i);
    const emailInput = screen.getByLabelText(/email/i);
    const motivationInput = screen.getByLabelText(/motivation/i);

    fireEvent.change(nameInput, { target: { value: 'Jane Doe' } });
    fireEvent.change(emailInput, { target: { value: 'not-an-email' } });
    fireEvent.change(motivationInput, {
      target: { value: 'I have many years of experience teaching and want to share my knowledge.' },
    });

    const submitButton = screen.getByRole('button', { name: /submit application/i });
    fireEvent.click(submitButton);

    expect(screen.getByText(/valid email/i)).toBeInTheDocument();
  });

  it('shows an error when motivation is too short', () => {
    render(<TeachPage />);

    const nameInput = screen.getByLabelText(/full name/i);
    const emailInput = screen.getByLabelText(/email/i);
    const motivationInput = screen.getByLabelText(/motivation/i);

    fireEvent.change(nameInput, { target: { value: 'Jane Doe' } });
    fireEvent.change(emailInput, { target: { value: 'jane@example.com' } });
    fireEvent.change(motivationInput, { target: { value: 'Too short' } });

    const submitButton = screen.getByRole('button', { name: /submit application/i });
    fireEvent.click(submitButton);

    expect(screen.getByText(/at least/i)).toBeInTheDocument();
  });

  it('shows a submitting state while the submission is pending', () => {
    jest.useFakeTimers();

    render(<TeachPage />);

    const nameInput = screen.getByLabelText(/full name/i);
    const emailInput = screen.getByLabelText(/email/i);
    const motivationInput = screen.getByLabelText(/motivation/i);

    fireEvent.change(nameInput, { target: { value: 'Jane Doe' } });
    fireEvent.change(emailInput, { target: { value: 'jane@example.com' } });
    fireEvent.change(motivationInput, {
      target: { value: 'I have many years of experience teaching and want to share my knowledge.' },
    });

    const submitButton = screen.getByRole('button', { name: /submit application/i });
    fireEvent.click(submitButton);

    expect(submitButton).toBeDisabled();

    act(() => {
      jest.advanceTimersByTime(600);
    });
  });

  it('shows the success state after a valid submission', () => {
    jest.useFakeTimers();

    render(<TeachPage />);

    const nameInput = screen.getByLabelText(/full name/i);
    const emailInput = screen.getByLabelText(/email/i);
    const motivationInput = screen.getByLabelText(/motivation/i);

    fireEvent.change(nameInput, { target: { value: 'Jane Doe' } });
    fireEvent.change(emailInput, { target: { value: 'jane@example.com' } });
    fireEvent.change(motivationInput, {
      target: { value: 'I have many years of experience teaching and want to share my knowledge.' },
    });

    const submitButton = screen.getByRole('button', { name: /submit application/i });
    fireEvent.click(submitButton);

    act(() => {
      jest.advanceTimersByTime(600);
    });

    expect(screen.getByText('Application Submitted!')).toBeInTheDocument();
    expect(mockToastSuccess).toHaveBeenCalled();
  });
});