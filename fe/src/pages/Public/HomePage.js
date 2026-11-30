import Header from '../../components/layout/Header';
import Footer from '../../components/layout/Footer';
import HeroSection from '../../components/home/HeroSection';
import ServicesSection from '../../components/home/ServicesSection';
import PetGallerySection from '../../components/home/PetGallerySection';
import PricingSection from '../../components/home/PricingSection';
import TestimonialsSection from '../../components/home/TestimonialsSection';
import BookingSection from '../../components/home/BookingSection';
import AvailabilitySection from '../../components/home/AvailabilitySection';
import '../../styles/home.css';
import '../../styles/ui.css';   // chuông thông báo trên header (notify-*)

// Thứ tự: giới thiệu -> về phòng khám -> dịch vụ -> quy trình khám -> khung giờ trống -> hỏi đáp -> đặt lịch.
export default function HomePage() {
  return (
    <div className="petcare-home">
      <Header />
      <main id="top">
        <HeroSection />
        <PetGallerySection />
        <ServicesSection />
        <PricingSection />
        <AvailabilitySection />
        <TestimonialsSection />
        <BookingSection />
      </main>
      <Footer />
    </div>
  );
}
