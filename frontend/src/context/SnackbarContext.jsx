import { createContext, useState, useContext } from 'react';

const SnackbarContext = createContext();

export const SnackbarProvider = ({ children }) => {
    const [snackbars, setSnackbars] = useState([]);

    const showSnackbar = (message, type = 'info') => {
        const id = Date.now();
        setSnackbars(prev => [...prev, { id, message, type }]);
        setTimeout(() => {
            setSnackbars(prev => prev.filter(s => s.id !== id));
        }, 3000);
    };

    return (
        <SnackbarContext.Provider value={{ showSnackbar }}>
            {children}
            <div className="snackbar-container">
                {snackbars.map(snackbar => (
                    <div key={snackbar.id} className={`snackbar ${snackbar.type}`}>
                        {snackbar.message}
                    </div>
                ))}
            </div>
        </SnackbarContext.Provider>
    );
};

export const useSnackbar = () => useContext(SnackbarContext);
