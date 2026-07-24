import React from 'react';
import { render, screen } from '@testing-library/react';
import App from '../App';

// Mock localStorage
const localStorageMock = {
  getItem: vi.fn(),
  setItem: vi.fn(),
  removeItem: vi.fn(),
  clear: vi.fn(),
};
global.localStorage = localStorageMock;

describe('App Component', () => {
  beforeEach(() => {
    localStorageMock.getItem.mockReturnValue(null);
  });

  it('renders without crashing', () => {
    render(<App />);
    expect(screen.getAllByText(/SkillSwap/i)[0]).toBeInTheDocument();
  });

  it('shows login button when not authenticated', () => {
    render(<App />);
    expect(screen.getAllByText('Login')[0]).toBeInTheDocument();
    expect(screen.getAllByText('Get Started')[0]).toBeInTheDocument();
  });

  it('shows home page by default', () => {
    render(<App />);
    expect(screen.getByText(/Connect, Swap/i)).toBeInTheDocument();
  });
});

describe('Navigation', () => {
  it('renders navigation bar', () => {
    render(<App />);
    expect(screen.getAllByText(/SkillSwap/i)[0]).toBeInTheDocument();
    expect(screen.getAllByPlaceholderText(/Search for skills/i)[0]).toBeInTheDocument();
  });
});
