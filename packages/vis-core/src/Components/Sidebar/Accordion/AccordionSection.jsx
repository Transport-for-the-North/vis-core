import { useId, useState } from 'react'
import styled from 'styled-components';

export const AccordionHeader = styled.button`
  cursor: pointer;
  padding: 10px;
  font-family: var(--font-sans);
  font-size: 0.9375rem;
  font-weight: 600;
  background-color: #f0f0f0;
  border: 1px solid #ddd;
  border-radius: 5px 5px ${({ $isOpen }) => ($isOpen ? '0 0' : '5px 5px')};
  margin-top: 5px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  transition: background-color 0.3s ease;
  width: 100%;
  text-align: left;
  color: inherit;
`;

export const AccordionIcon = styled.span`
  display: inline-block;
  width: 10px;
  height: 10px;
  border-right: 2px solid currentColor;
  border-bottom: 2px solid currentColor;
  transform: ${({ $isOpen }) => ($isOpen ? 'rotate(45deg)' : 'rotate(-45deg)')};
  transition: transform 0.3s ease;
`;

const AccordionContent = styled.div`
  overflow: ${({ $isOpen }) => ($isOpen ? 'visible' : 'hidden')};
  transition: max-height 0.3s ease, padding 0.3s ease;
  padding: ${({ $isOpen }) => ($isOpen ? '15px' : '0')} 20px;
  -webkit-user-select: text;
  -moz-user-select: text;
  -ms-user-select: text;
  user-select: text;
  font-family: var(--font-sans);
  font-size: 0.85rem;
  line-height: 1.45;
  background-color: #fff;
  border: ${({ $isOpen }) => ($isOpen ? '1px' : '0')} solid #ddd;
  border-radius: 0 0 5px 5px;

  p,
  li,
  span,
  label {
    font-size: inherit;
  }
`;

/**
 * AccordionSection component represents a section in an accordion menu.
 * It contains a title and collapsible content.
 * @property {string} title - The title of the accordion section.
 * @property {ReactNode} children - The content of the accordion section.
 * @property {boolean} [defaultValue=false] - The default state of the accordion section (open or closed). Defaults to false (closed).
 * @property {ReactNode} [statusNode] - Optional node rendered in the header, usually for status icons or warnings.
 * @returns {JSX.Element} The rendered AccordionSection component.
 */
export const AccordionSection = ({ title, children, defaultValue, statusNode }) => {
  const [isOpen, setIsOpen] = useState(defaultValue);
  const sectionId = useId();
  const contentId = `accordion-content-${sectionId}`;
  const titleId = `accordion-title-${sectionId}`;

  const toggleAccordion = () => {
    setIsOpen(!isOpen);
  };

  return (
    <>
      <AccordionHeader
        type="button"
        onClick={toggleAccordion}
        $isOpen={isOpen}
        aria-expanded={isOpen}
        aria-controls={contentId}
        id={titleId}
      >
        <div>{title}</div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          {statusNode}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: '20px', height: '20px', transform: isOpen ? 'translateY(-2px)' : 'translateX(-2px)' }}>
            <AccordionIcon $isOpen={isOpen} />
          </div>
        </div>
      </AccordionHeader>
      <AccordionContent
        $isOpen={isOpen}
        className="selectable-text"
        id={contentId}
        role="region"
        aria-labelledby={titleId}
      >
        {isOpen && children}
      </AccordionContent>
    </>
  );
};