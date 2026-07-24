import React from 'react';
import { render, screen } from '@testing-library/react';
import App from '../App';

// Mock localStorage
const localStorageMock = {
  getItem: jest.fn(),
  setItem: jest.fn(),
  removeItem: jest.fn(),
  clear: jest.fn(),
};
global.localStorage = localStorageMock;

describe('App Component', () => {
  beforeEach(() => {
    localStorageMock.getItem.mockReturnValue(null);
  });

  it('renders without crashing', () => {
    render(<App />);
    expect(screen.getByText('SkillSwap Connect')).toBeInTheDocument();
  });

  it('shows login button when not authenticated', () => {
    render(<App />);
    expect(screen.getByText('Login')).toBeInTheDocument();
    expect(screen.getByText('Register')).toBeInTheDocument();
  });

  it('shows home page by default', () => {
    render(<App />);
    expect(screen.getByText(/Find Your Perfect/)).toBeInTheDocument();
  });
});

describe('Navigation', () => {
  it('renders navigation bar', () => {
    render(<App />);
    expect(screen.getByText('SkillSwap Connect')).toBeInTheDocument();
    expect(screen.getByPlaceholderText(/Search for skills/)).toBeInTheDocument();
  });
});
