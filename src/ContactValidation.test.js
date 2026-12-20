import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import ContactPage from './pages/Contact';
import ContactSection from './components/sections/Contact';
import { churchAPI } from './services/api';

jest.mock('./services/api', () => ({
  churchAPI: {
    getChurchInfo: jest.fn(),
    submitContact: jest.fn(),
  },
}));

beforeEach(() => {
  jest.clearAllMocks();
  churchAPI.getChurchInfo.mockResolvedValue({ data: [] });
  churchAPI.submitContact.mockResolvedValue({});
});

describe.each([
  ['contact page', ContactPage, 'General Inquiry'],
  ['home contact section', ContactSection, 'Question'],
])('%s', (_name, Component, subject) => {
  test('shows the requirement and prevents messages shorter than 10 characters', async () => {
    render(<Component />);

    const message = await screen.findByLabelText(/message \*/i);
    expect(screen.getByText('Your message must be at least 10 characters long.')).toBeInTheDocument();
    expect(message).toHaveAttribute('minLength', '10');

    fireEvent.change(screen.getByLabelText(/name \*/i), { target: { value: 'Jane Doe' } });
    fireEvent.change(screen.getByLabelText(/email/i), { target: { value: 'jane@example.com' } });
    fireEvent.change(screen.getByLabelText(/subject/i), { target: { value: subject } });
    fireEvent.change(message, { target: { value: '123456789' } });
    fireEvent.submit(message.closest('form'));

    expect(message).toHaveAttribute('aria-invalid', 'true');
    expect(churchAPI.submitContact).not.toHaveBeenCalled();

    fireEvent.change(message, { target: { value: '1234567890' } });
    expect(message).toHaveAttribute('aria-invalid', 'false');
    fireEvent.submit(message.closest('form'));

    await waitFor(() => expect(churchAPI.submitContact).toHaveBeenCalledWith({
      name: 'Jane Doe',
      email: 'jane@example.com',
      subject,
      message: '1234567890',
    }));
    expect(await screen.findByText(/thank you for your message/i)).toBeInTheDocument();
    expect(message).toHaveValue('');
    expect(message).toHaveAttribute('aria-invalid', 'false');
  });
});
