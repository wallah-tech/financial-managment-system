"use client";

import { useState, useEffect } from 'react';

export default function ThemeToggle() {
    const [isLight, setIsLight] = useState(false);

    useEffect(() => {
        const savedTheme = localStorage.getItem('theme');
        if (savedTheme === 'light') {
            setIsLight(true);
            document.documentElement.classList.add('light-mode');
        }
    }, []);

    const toggleTheme = () => {
        const newLight = !isLight;
        setIsLight(newLight);
        if (newLight) {
            document.documentElement.classList.add('light-mode');
            localStorage.setItem('theme', 'light');
        } else {
            document.documentElement.classList.remove('light-mode');
            localStorage.setItem('theme', 'dark');
        }
    };

    return (
        <button onClick={toggleTheme} className="theme-toggle" title="Toggle Visual Style">
            {isLight ? '🌙' : '☀️'}
            <style jsx>{`
                .theme-toggle {
                    background: rgba(255, 255, 255, 0.05);
                    border: 1px solid var(--border);
                    color: white;
                    padding: 0.5rem;
                    border-radius: 8px;
                    cursor: pointer;
                    transition: all 0.2s;
                    font-size: 1.2rem;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                }
                .theme-toggle:hover {
                    background: rgba(255, 255, 255, 0.1);
                    transform: translateY(-2px);
                }
            `}</style>
        </button>
    );
}
