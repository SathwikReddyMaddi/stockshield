import React from "react";
export const Auth = React.createContext(null);
export const useAuth = () => React.useContext(Auth);
