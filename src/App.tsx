import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider } from "@/hooks/useAuth";
import { ThemeProvider } from "@/components/ThemeProvider";
import PageTransition from "@/components/PageTransition";
import Index from "./pages/Index.tsx";
import NotFound from "./pages/NotFound.tsx";
import About from "./pages/About.tsx";
import Methodology from "./pages/Methodology.tsx";
import Transparency from "./pages/Transparency.tsx";
import Funding from "./pages/Funding.tsx";
import Search from "./pages/Search.tsx";
import Forensic from "./pages/Forensic.tsx";
import Auth from "./pages/Auth.tsx";
import AllFacts from "./pages/AllFacts.tsx";
import Profile from "./pages/Profile.tsx";
import Admin from "./pages/Admin.tsx";
import FactCheckDetail from "./pages/FactCheckDetail.tsx";
import Dataset from "./pages/Dataset.tsx";
import Impact from "./pages/Impact.tsx";
import Research from "./pages/Research.tsx";
import Observatory from "./pages/Observatory.tsx";
import Verified from "./pages/Verified.tsx";
import JoinWithUs from "./pages/JoinWithUs.tsx";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <ThemeProvider>
    <AuthProvider>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <PageTransition>
        <Routes>
          <Route path="/" element={<Index />} />
          <Route path="/about" element={<About />} />
          <Route path="/methodology" element={<Methodology />} />
          <Route path="/transparency" element={<Transparency />} />
          <Route path="/funding" element={<Funding />} />
          <Route path="/search" element={<Search />} />
          <Route path="/forensic" element={<Forensic />} />
            <Route path="/all-facts" element={<AllFacts />} />
            <Route path="/auth" element={<Auth />} />
            <Route path="/profile" element={<Profile />} />
            <Route path="/admin" element={<Admin />} />
            <Route path="/fact/:id" element={<FactCheckDetail />} />
            <Route path="/dataset" element={<Dataset />} />
            <Route path="/impact" element={<Impact />} />
            <Route path="/research" element={<Research />} />
            <Route path="/observatory" element={<Observatory />} />
            <Route path="/verified" element={<Verified />} />
            <Route path="/join-with-us" element={<JoinWithUs />} />
          {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
          <Route path="*" element={<NotFound />} />
        </Routes>
        </PageTransition>
      </BrowserRouter>
    </TooltipProvider>
    </AuthProvider>
    </ThemeProvider>
  </QueryClientProvider>
);

export default App;
