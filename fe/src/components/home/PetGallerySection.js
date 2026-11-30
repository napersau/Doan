import SectionHeading from '../common/SectionHeading';
import { aboutPhotos, aboutPoints } from '../../constants/homeData';

/** "Về PawCare": ảnh thú cưng tại phòng khám kèm những điểm khác biệt trong cách phòng khám làm việc. */
export default function PetGallerySection() {
  return (
    <section id="about" className="section">
      <div className="container">
        <SectionHeading icon="🏥" eyebrow="Về PawCare" description="Một phòng khám thú y với quy trình rõ ràng, để gia đình luôn biết bé đang ở bước nào của buổi khám.">Nơi các bé được <span className="gradient-text">chăm sóc chu đáo</span></SectionHeading>
        <div className="about-grid">
          <div className="about-photos">
            {aboutPhotos.map((photo) => <figure className="pet-card" key={photo.image}><img src={photo.image} alt={photo.alt} loading="lazy" /></figure>)}
          </div>
          <ul className="about-points">
            {aboutPoints.map((point) => <li key={point.title}><span aria-hidden="true">{point.icon}</span><div><strong>{point.title}</strong><p>{point.description}</p></div></li>)}
          </ul>
        </div>
      </div>
    </section>
  );
}
