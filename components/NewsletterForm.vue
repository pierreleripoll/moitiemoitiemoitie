<template>
  <div class="newsletter-component">
    <form class="newsletter-form" @submit.prevent="handleSubmit">
      <!-- Form header -->
      <h2 class="newsletter-title">Newsletter</h2>
      <p class="newsletter-subtitle">
        Recevez des nouvelles du collectif directement dans votre boîte mail en
        vous inscrivant à notre newsletter avec le formulaire ci-dessous :
      </p>

      <!-- Success message -->
      <div v-if="submitted" class="newsletter-success">
        <h4>Votre inscription a été enregistrée avec succès !</h4>
        <button type="button" @click="resetForm" class="newsletter-button">
          &laquo; Retour
        </button>
      </div>

      <!-- Form fields -->
      <div v-else class="newsletter-content">
        <!-- Email field -->
        <div class="form-group">
          <div class="form-label">
            <label for="email">Email</label>
            <span class="required">*</span>
          </div>
          <input
            type="email"
            id="email"
            autocomplete="email"
            v-model="email"
            required
          />
        </div>

        <!-- First name field -->
        <div class="form-group">
          <div class="form-label">
            <label for="firstname">Prénom</label>
          </div>
          <input
            type="text"
            id="firstname"
            autocomplete="given-name"
            v-model="firstname"
          />
        </div>

        <!-- Last name field -->
        <div class="form-group">
          <div class="form-label">
            <label for="lastname">Nom</label>
          </div>
          <input
            type="text"
            id="lastname"
            autocomplete="family-name"
            v-model="lastname"
          />
        </div>

        <!-- RGPD notice -->
        <div class="newsletter-rgpd">
          (Votre adresse de messagerie est uniquement utilisée pour vous envoyer
          notre lettre d'information ainsi que des informations concernant nos
          activités. Vous pouvez à tout moment utiliser le lien de désabonnement
          intégré dans chacun de nos mails.)
        </div>

        <!-- Captcha. Only in the browser, so we never miss its message -->
        <iframe
          v-if="captchaId"
          :key="captchaId"
          :src="CAPTCHA_URL"
          title="Captcha"
          class="newsletter-captcha"
          sandbox="allow-same-origin allow-scripts allow-popups"
        />

        <p v-if="error" class="newsletter-error" role="alert">{{ error }}</p>

        <!-- Submit button -->
        <div class="form-submit">
          <button type="submit" :disabled="loading || !captchaId" class="newsletter-button">
            {{ loading ? "Envoi..." : "Valider" }}
          </button>
        </div>
      </div>
    </form>
  </div>
</template>

<script setup>
import { ref, onMounted, onBeforeUnmount } from "vue";

// These values come from the code that Infomaniak gives for the form
// (Manager > Newsletter > Formulaires). If the form changes there, update them.
const WEBFORM_ID = "20157";
const WEBFORM_KEY =
  "eyJpdiI6IjhUczYzYWNWakRRdnJKSTM2UlRlXC9FanpyT05sQ1Z1bFVrNFJ1WFJXcG1jPSIsIm1hYyI6IjZlNjNjNzI5NjVmY2JmZWNiYjliM2VjZjY3NThlYjNmMTc5MWI0M2Y4ZWI4ZWYyNmFkZTljMTUxMzQ1MzFlOTQiLCJ2YWx1ZSI6ImdYYlVJZGExRnhxVVl6bFBvVUM4d2ZoZFJJdzhUN0xmTXZ3aVJsOXlFUEk9In0=";
const SUBMIT_URL = `https://newsletter.infomaniak.com/v3/api/1/newsletters/webforms/${WEBFORM_ID}/submit`;
const CAPTCHA_URL =
  "https://captcha.infomaniak.com/widget/?sitekey=wKJaAigS1e48fWgqtjvg5w7rKA6QIwmy";

const GENERIC_ERROR =
  "L'inscription n'a pas fonctionné. Réessayez dans une minute ou écrivez-nous par mail.";

// Form state
const email = ref("");
const firstname = ref("");
const lastname = ref("");
const submitted = ref(false);
const loading = ref(false);
const error = ref("");

// The captcha iframe sends us a token when the visitor ticks the box.
// A new captchaId reloads the iframe (0 = not displayed yet).
const captchaId = ref(0);
let captchaToken = "";

const resetCaptcha = () => {
  captchaToken = "";
  captchaId.value++;
};

const onCaptchaMessage = (event) => {
  if (event.origin !== new URL(CAPTCHA_URL).origin) return;
  if (event.data?.token) {
    captchaToken = event.data.token;
    error.value = "";
  }
};

onMounted(() => {
  window.addEventListener("message", onCaptchaMessage);
  resetCaptcha();
});
onBeforeUnmount(() => window.removeEventListener("message", onCaptchaMessage));

// Infomaniak doesn't allow fetch from another site (no CORS), only JSONP:
// we load the URL as a script, and it calls our callback with the result.
const jsonp = (url, params) =>
  new Promise((resolve, reject) => {
    const callback = `newsletterCallback${Date.now()}`;
    const script = document.createElement("script");
    const timeout = setTimeout(() => finish(reject, new Error("timeout")), 15000);

    const finish = (done, value) => {
      clearTimeout(timeout);
      script.remove();
      // keep an empty function, in case the answer comes after the timeout
      window[callback] = () => {};
      done(value);
    };

    window[callback] = (result) => finish(resolve, result);
    script.onerror = () => finish(reject, new Error("network"));
    // "_" avoids the browser cache
    script.src = `${url}?${new URLSearchParams({ ...params, callback, _: Date.now() })}`;
    document.head.appendChild(script);
  });

const handleSubmit = async () => {
  if (loading.value) return;
  if (!captchaToken) {
    error.value = "Cochez la case du captcha avant de valider.";
    return;
  }

  loading.value = true;
  error.value = "";
  try {
    const result = await jsonp(SUBMIT_URL, {
      email: "", // trap for bots, must stay empty
      key: WEBFORM_KEY,
      webform_id: WEBFORM_ID,
      "inf[1]": email.value,
      "inf[2]": firstname.value,
      "inf[3]": lastname.value,
      mcaptcha__token: captchaToken,
    });
    const errors = result.err || {};
    if (Object.keys(errors).length === 0) {
      submitted.value = true;
    } else if ("1" in errors) {
      error.value = errors["1"] || "Cette adresse email n'est pas valide.";
    } else {
      error.value = Object.values(errors).find(Boolean) || GENERIC_ERROR;
    }
  } catch {
    error.value = GENERIC_ERROR;
  } finally {
    loading.value = false;
    // a token works only once
    resetCaptcha();
  }
};

// Reset the form
const resetForm = () => {
  submitted.value = false;
  email.value = "";
  firstname.value = "";
  lastname.value = "";
};
</script>

<style scoped>
.newsletter-component {
  margin: 0 auto;
  margin-top: 1rem;
}

.newsletter-form {
  text-transform: lowercase; /* Matching your site's style */
}

.newsletter-title {
  margin: 0 0 1rem 0;
}

/* .newsletter-subtitle {
  margin-bottom: 1rem;
} */
.newsletter-content {
  display: flex;
  flex-direction: column;
}

.form-group {
  margin-bottom: 1rem;
}

.form-label {
  display: flex;
  margin-bottom: 0.5rem;
}

.required {
  color: red;
  margin-left: 4px;
}

input {
  width: 100%;
  height: 35px;
  border: 1px solid rgba(0, 0, 0, 0.6);
  padding-left: 0.5rem;
  box-sizing: border-box;
  background-color: white;
}

input:focus {
  outline: none;
  border-color: #444;
}

.newsletter-rgpd {
  font-size: smaller;
  margin: 0rem 0 1rem;
  line-height: 1.2;
}

.newsletter-captcha {
  width: 100%;
  max-width: 304px;
  height: 78px;
  border: none;
  margin-bottom: 1rem;
}

.newsletter-error {
  color: red;
  margin: 0 0 1rem;
}

.form-submit {
  display: flex;
  justify-content: flex-end;
}

.newsletter-button {
  background-color: rgba(0, 0, 0, 0.6);
  color: white;
  border: none;
  padding: 0.7rem 1.5rem;
  cursor: pointer;
  font-size: 1em;
  text-transform: lowercase;
}

.newsletter-button:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.newsletter-button:hover:not(:disabled) {
  background-color: #444444;
}

.newsletter-success {
  text-align: center;
  padding: 2rem 0;
}
</style>
