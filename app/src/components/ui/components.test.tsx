import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Button } from './Button';
import { Input } from './Input';
import { Badge } from './Badge';
import { EmptyState } from './EmptyState';
import { ErrorState } from './ErrorState';
import { Card } from './Card';

describe('UI Component Unit & Accessibility Tests', () => {
  describe('Button Component', () => {
    it('renders with accessible min-touch target class and default styling', () => {
      render(<Button>Click Me</Button>);
      const btn = screen.getByRole('button', { name: /click me/i });
      expect(btn).toBeInTheDocument();
      expect(btn).toHaveClass('min-h-touch');
      expect(btn).toHaveClass('touch-manipulation');
    });

    it('shows loading spinner and disables button when loading=true', () => {
      render(<Button loading>Submit</Button>);
      const btn = screen.getByRole('button');
      expect(btn).toBeDisabled();
      expect(screen.getByRole('status')).toBeInTheDocument();
    });

    it('handles click events properly', async () => {
      const handleClick = vi.fn();
      render(<Button onClick={handleClick}>Action</Button>);
      await userEvent.click(screen.getByRole('button'));
      expect(handleClick).toHaveBeenCalledTimes(1);
    });
  });

  describe('Input Component', () => {
    it('links label and input via htmlFor and id', () => {
      render(<Input label="Phone Number" />);
      const input = screen.getByLabelText(/phone number/i);
      expect(input).toBeInTheDocument();
      expect(input).toHaveClass('text-input'); // >= 16px font preventing iOS zoom
    });

    it('associates error message with aria-describedby and marks aria-invalid', () => {
      render(<Input label="Full Name" error="Name is required" />);
      const input = screen.getByLabelText(/full name/i);
      expect(input).toHaveAttribute('aria-invalid', 'true');
      expect(screen.getByRole('alert')).toHaveTextContent(/name is required/i);
    });

    it('shows hint text when no error exists', () => {
      render(<Input label="User ID" hint="Your gym username" />);
      expect(screen.getByText(/your gym username/i)).toBeInTheDocument();
    });
  });

  describe('Badge Component', () => {
    it('renders accessible text indicators along with color (never color alone)', () => {
      render(<Badge status="Active" />);
      expect(screen.getByRole('status')).toHaveTextContent(/● Active/i);
    });

    it('renders Expiring badge with warning indicator', () => {
      render(<Badge status="Expiring" />);
      expect(screen.getByRole('status')).toHaveTextContent(/⚠ Expiring/i);
    });

    it('renders Expired badge with cross indicator', () => {
      render(<Badge status="Expired" />);
      expect(screen.getByRole('status')).toHaveTextContent(/✕ Expired/i);
    });

    it('renders Pending badge with clock indicator', () => {
      render(<Badge status="Pending" />);
      expect(screen.getByRole('status')).toHaveTextContent(/◷ Pending/i);
    });
  });

  describe('Empty & Error States', () => {
    it('renders EmptyState with message and action button', async () => {
      const handleAction = vi.fn();
      render(
        <EmptyState
          message="Koi member nahi hai abhi"
          actionLabel="Add Member"
          onAction={handleAction}
        />
      );
      expect(screen.getByText(/koi member nahi hai abhi/i)).toBeInTheDocument();
      const btn = screen.getByRole('button', { name: /add member/i });
      await userEvent.click(btn);
      expect(handleAction).toHaveBeenCalledTimes(1);
    });

    it('renders ErrorState with retry button', async () => {
      const handleRetry = vi.fn();
      render(<ErrorState message="Server connection failed" onRetry={handleRetry} />);
      expect(screen.getByText(/server connection failed/i)).toBeInTheDocument();
      await userEvent.click(screen.getByRole('button', { name: /retry/i }));
      expect(handleRetry).toHaveBeenCalledTimes(1);
    });
  });

  describe('Card Component', () => {
    it('renders as div or button depending on onClick', async () => {
      const handleClick = vi.fn();
      const { rerender } = render(<Card>Static Card</Card>);
      expect(screen.getByText('Static Card').tagName.toLowerCase()).toBe('div');

      rerender(<Card onClick={handleClick}>Tappable Card</Card>);
      const btnCard = screen.getByRole('button', { name: /tappable card/i });
      expect(btnCard).toHaveClass('min-h-touch');
      await userEvent.click(btnCard);
      expect(handleClick).toHaveBeenCalledTimes(1);
    });
  });
});
