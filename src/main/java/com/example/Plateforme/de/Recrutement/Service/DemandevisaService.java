package com.example.Plateforme.de.Recrutement.Service;

import com.example.Plateforme.de.Recrutement.model.Demandevisa;
import com.example.Plateforme.de.Recrutement.model.Documentvisa;
import com.example.Plateforme.de.Recrutement.model.File;
import com.example.Plateforme.de.Recrutement.model.Visa;
import com.example.Plateforme.de.Recrutement.repository.DemandeVisaRepository;
import com.example.Plateforme.de.Recrutement.repository.DocumentVisaRepository;
import com.example.Plateforme.de.Recrutement.repository.FileRepository;
import com.example.Plateforme.de.Recrutement.repository.VisaRepository;
import lombok.AllArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;

@Slf4j
@AllArgsConstructor
@Service
public class DemandevisaService {

    private final DemandeVisaRepository  demandeVisaRepository;
    private final DocumentVisaRepository documentVisaRepository;
    private final VisaRepository         visaRepository;
    private final FileRepository         fileRepository;

    private static final List<String> DOCS_DEFAUT = List.of(
            "Passeport", "Contrat travail", "Photo", "Justificatif"
    );

    @Transactional
    public Demandevisa createDemandeWithDocs(Demandevisa demande,
                                             java.util.List<String> documentsRequis) {
        demande.setStatut("DOCUMENTS_REQUIS");

        Demandevisa saved = demandeVisaRepository.save(demande);

        java.util.List<String> docs = (documentsRequis != null && !documentsRequis.isEmpty())
                ? documentsRequis
                : DOCS_DEFAUT;

        docs.forEach(nomDoc -> {
            Documentvisa doc = new Documentvisa();
            doc.setDemandeVisa(saved);
            doc.setNomDocument(nomDoc instanceof String ? (String) nomDoc : nomDoc.toString());
            doc.setStatut("MANQUANT");
            documentVisaRepository.save(doc);
        });

        log.info("✅ Demande visa créée id={} statut=DOCUMENTS_REQUIS docs={}", saved.getId(), docs.size());
        return saved;
    }

    public List<Demandevisa> getAllDemandes() {
        return demandeVisaRepository.findAllByOrderByDateCreationDesc();
    }

    public List<Demandevisa> getDemandesByCandidatId(Long candidatId) {
        return demandeVisaRepository.findByCandidat_Id(candidatId);
    }

    public List<Demandevisa> getDemandesByCandidatureId(Long candidatureId) {
        return demandeVisaRepository.findByCandidature_Id(candidatureId);
    }

    public Demandevisa getDemandeById(Long id) {
        return demandeVisaRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Demande visa introuvable: " + id));
    }

    @Transactional
    public Demandevisa createDemande(Demandevisa demande) {
        demande.setStatut("DOCUMENTS_REQUIS");
        Demandevisa saved = demandeVisaRepository.save(demande);

        DOCS_DEFAUT.forEach(nomDoc -> {
            Documentvisa doc = new Documentvisa();
            doc.setDemandeVisa(saved);
            doc.setNomDocument(nomDoc);
            doc.setStatut("MANQUANT");
            documentVisaRepository.save(doc);
        });

        log.info("✅ Demande visa créée id={}", saved.getId());
        return saved;
    }

    @Transactional
    public Map<String, Object> updateStatut(Long id, String statut) {
        Demandevisa demande = getDemandeById(id);
        demande.setStatut(statut);
        demandeVisaRepository.save(demande);

        Map<String, Object> result = new HashMap<>();
        result.put("demande", demande);

        if ("APPROUVE".equals(statut)) {
            if (visaRepository.findByDemandeVisa_Id(id).isPresent()) {
                log.warn("Visa déjà existant pour demande {}", id);
                visaRepository.findByDemandeVisa_Id(id).ifPresent(v -> result.put("visa", v));
            } else {
                Visa visa = new Visa();
                visa.setDemandeVisa(demande);
                visa.setType(demande.getTypeVisa());
                visa.setPays(demande.getPays());
                visa.setStatut("VALIDE");
                Visa savedVisa = visaRepository.save(visa);
                result.put("visa", savedVisa);
                log.info("🎉 Visa généré id={} pour demande={}", savedVisa.getId(), id);
            }
        }
        return result;
    }

    @Transactional
    public void deleteDemande(Long id) {
        if (!demandeVisaRepository.existsById(id))
            throw new RuntimeException("Demande visa introuvable: " + id);

        documentVisaRepository.deleteByDemandeVisa_Id(id);
        visaRepository.findByDemandeVisa_Id(id)
                .ifPresent(v -> visaRepository.deleteById(v.getId()));
        demandeVisaRepository.deleteById(id);
    }

    public List<Documentvisa> getDocumentsByDemandeId(Long demandeId) {
        return documentVisaRepository.findByDemandeVisa_Id(demandeId);
    }

    // Mise a jour statut seul (sans fichier) — ex: admin valide/refuse
    public Documentvisa updateDocumentStatut(Long docId, String statut, String fichierUrl) {
        Documentvisa doc = documentVisaRepository.findById(docId)
                .orElseThrow(() -> new IllegalArgumentException("Document introuvable: " + docId));
        if (statut != null && !statut.isBlank()) {
            doc.setStatut(statut);
        }
        // fichierUrl ignore : la relation file est geree via updateDocumentWithFile()
        return documentVisaRepository.save(doc);
    }

    // Mise a jour avec fichier — appelee par DemandeVisaController apres upload
    @Transactional
    public Documentvisa updateDocumentWithFile(Long docId, String statut, File file) {
        Documentvisa doc = documentVisaRepository.findById(docId)
                .orElseThrow(() -> new IllegalArgumentException("Document introuvable: " + docId));
        if (statut != null && !statut.isBlank()) {
            doc.setStatut(statut);
        }
        if (file != null) {
            doc.setFile(file);
        }
        return documentVisaRepository.save(doc);
    }

    // NOUVEAU -- appele par POST /api/visa/{visaId}/documents (DashboardCandidat handleAddExtraDoc)
    @Transactional
    public Documentvisa addDocument(Long visaId, String nomDocument, String type, String statut) {
        Demandevisa visa = demandeVisaRepository.findById(visaId)
                .orElseThrow(() -> new IllegalArgumentException("Visa introuvable id=" + visaId));

        Documentvisa doc = new Documentvisa();
        doc.setDemandeVisa(visa);
        doc.setNomDocument(nomDocument);
        doc.setStatut(statut != null ? statut : "MANQUANT");
        // Si ton modele Documentvisa a un champ 'type', garde cette ligne, sinon supprime-la
        // doc.setType(type);

        log.info("Ajout document -- visaId={} nom={}", visaId, nomDocument);
        return documentVisaRepository.save(doc);
    }

    public Optional<Visa> getVisaByDemandeId(Long demandeId) {
        return visaRepository.findByDemandeVisa_Id(demandeId);
    }

    public List<Visa> getAllVisas() {
        return visaRepository.findAll();
    }

    public Map<String, Object> getStats() {
        Map<String, Object> stats = new HashMap<>();
        long total     = demandeVisaRepository.count();
        long approuves = demandeVisaRepository.countByStatut("APPROUVE");
        long attente   = demandeVisaRepository.countByStatut("EN_COURS")
                + demandeVisaRepository.countByStatut("SOUMIS")
                + demandeVisaRepository.countByStatut("DOCUMENTS_REQUIS");
        long refuses   = demandeVisaRepository.countByStatut("REFUSE");
        long visasValides = visaRepository.findByStatut("VALIDE").size();

        stats.put("total",          total);
        stats.put("approuves",      approuves);
        stats.put("attente",        attente);
        stats.put("refuses",        refuses);
        stats.put("visasValides",   visasValides);
        stats.put("tauxApprobation", total > 0 ? Math.round((double) approuves / total * 100) : 0);
        return stats;
    }

    public Map<String, Object> getDemandeAvecDocs(Long id) {
        Demandevisa demande = getDemandeById(id);
        List<Documentvisa> docs = documentVisaRepository.findByDemandeVisa_Id(id);
        long fournis = docs.stream()
                .filter(d -> "FOURNI".equals(d.getStatut()) || "VALIDE".equals(d.getStatut()))
                .count();

        Map<String, Object> result = new HashMap<>();
        result.put("demande",    demande);
        result.put("documents",  docs);
        result.put("docsFournis", fournis);
        result.put("docsTotal",  docs.size());

        visaRepository.findByDemandeVisa_Id(id).ifPresent(v -> result.put("visa", v));
        return result;
    }

    // ✅ FIX: remplacé demandevisaRepository (typo) par demandeVisaRepository
    public Object updateStatutAvecNote(Long id, String statut, String noteAdmin) {
        Demandevisa demande = demandeVisaRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Demande visa #" + id + " introuvable"));

        if (statut != null && !statut.isBlank())
            demande.setStatut(statut);

        if (noteAdmin != null)
            demande.setNoteEntreprise(noteAdmin);

        return demandeVisaRepository.save(demande);
    }
}