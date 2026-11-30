import SectionHeading from '../common/SectionHeading';
import { faqs } from '../../constants/homeData';

/** Khách hàng thường hỏi: giải đáp theo đúng quy tắc đặt lịch và khám bệnh của phòng khám. */
export default function TestimonialsSection() {
  return (
    <section id="faq" className="section">
      <div className="container">
        <SectionHeading icon="💬" eyebrow="Hỏi đáp" description="Những điều khách hàng hay hỏi trước khi đưa bé đến khám.">Câu hỏi <span className="gradient-text">thường gặp</span></SectionHeading>
        <div className="faq-list">
          {faqs.map((item) => <details className="faq-item" key={item.question}><summary>{item.question}</summary><p>{item.answer}</p></details>)}
        </div>
      </div>
    </section>
  );
}
