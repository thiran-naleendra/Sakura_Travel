# whatsapp configuration

Set whatsapp in data/settings.json to a quoted international number with country code and digits only. Enable the corresponding data/services.json record. Await inquiryLink(serviceId, detail, lang) from assets/js/whatsapp.js with tours, custom-tour, airport-transfers, bike-rental or tour-guide. Hide the link on null. Otherwise set an anchor href and data-service to its service ID for click tracking. Never navigate automatically.
